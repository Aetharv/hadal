"use client";

import React from "react";
import type { SpecimenIllustrationId } from "@/lib/archiveSpecimens";

interface SpecimenIllustrationProps {
  id: SpecimenIllustrationId;
  className?: string;
  accent?: "cyan" | "amber";
}

export function SpecimenIllustration({
  id,
  className = "",
  accent = "cyan",
}: SpecimenIllustrationProps) {
  const primary = accent === "amber" ? "#FF5500" : "#00F0FF";
  const softFill =
    accent === "amber" ? "rgba(255, 85, 0, 0.08)" : "rgba(0, 240, 255, 0.08)";

  return (
    <svg
      viewBox="0 0 360 180"
      className={`w-full h-full select-none ${className}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Subtle Blueprint Grid + Reticle Frame */}
      <g stroke="rgba(255,255,255,0.07)" strokeWidth="0.75">
        <line x1="0" y1="45" x2="360" y2="45" strokeDasharray="3 5" />
        <line x1="0" y1="90" x2="360" y2="90" strokeDasharray="2 6" />
        <line x1="0" y1="135" x2="360" y2="135" strokeDasharray="3 5" />
        <line x1="90" y1="0" x2="90" y2="180" strokeDasharray="3 5" />
        <line x1="180" y1="0" x2="180" y2="180" strokeDasharray="2 6" />
        <line x1="270" y1="0" x2="270" y2="180" strokeDasharray="3 5" />
      </g>
      <path
        d="M12 22 L12 12 L22 12 M338 12 L348 12 L348 22 M12 158 L12 168 L22 168 M338 168 L348 168 L348 158"
        stroke={primary}
        strokeOpacity="0.45"
        strokeWidth="1"
      />

      {id === "architeuthis-dux" && (
        <g>
          {/* Diamond Rear Fins */}
          <path
            d="M250 86 L295 48 L322 90 L295 132 L250 94 Z"
            fill={softFill}
            stroke={primary}
            strokeWidth="1.2"
          />
          {/* Torpedo Mantle + Collar */}
          <path
            d="M322 90 C285 60, 215 58, 172 72 L152 76 L152 104 L172 108 C215 122, 285 120, 322 90 Z"
            fill="rgba(3, 12, 28, 0.72)"
            stroke={primary}
            strokeWidth="1.5"
          />
          {/* 27cm Eye Glint Callout */}
          <circle cx="158" cy="83" r="6" stroke={primary} strokeWidth="1.1" />
          <circle cx="158" cy="83" r="2.2" fill={primary} />
          <path d="M158 77 L145 48 L108 48" stroke="rgba(255,255,255,0.4)" strokeWidth="0.8" />
          <text x="58" y="45" fill="rgba(255,255,255,0.6)" fontSize="7.5" fontFamily="monospace">
            27CM EYE
          </text>
          {/* 8 Arms */}
          <path
            d="M152 78 C122 62, 88 58, 56 66 M152 82 C118 72, 84 72, 52 78 M152 88 C115 86, 82 86, 48 90 M152 94 C118 98, 84 102, 52 104 M152 100 C122 112, 92 120, 62 118"
            stroke={primary}
            strokeOpacity="0.72"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* 2 Extra-Long Feeding Tentacles + Clubs */}
          <path
            d="M152 85 C115 80, 75 98, 28 84 M152 96 C112 114, 72 122, 24 134"
            stroke={primary}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <ellipse cx="26" cy="84" rx="5" ry="2.4" fill={primary} fillOpacity="0.5" stroke={primary} />
          <ellipse cx="22" cy="134" rx="5" ry="2.4" fill={primary} fillOpacity="0.5" stroke={primary} />
        </g>
      )}

      {id === "melanocetus-johnsonii" && (
        <g>
          {/* Globose Body */}
          <path
            d="M112 108 C108 66, 152 44, 198 54 C236 62, 258 84, 278 96 L296 76 L292 118 L274 106 C248 128, 196 142, 148 134 C126 130, 114 120, 112 108 Z"
            fill={softFill}
            stroke={primary}
            strokeWidth="1.5"
          />
          {/* Open Jaw & Fangs */}
          <path
            d="M112 108 L82 96 L104 126 C116 136, 134 136, 150 132"
            stroke={primary}
            strokeWidth="1.4"
          />
          <path
            d="M88 99 L94 111 M98 103 L103 115 M108 107 L112 118 M92 118 L99 109 M103 123 L108 114"
            stroke="#ffffff"
            strokeOpacity="0.85"
            strokeWidth="1.1"
          />
          {/* Illicium Stalk + Glowing Esca Lure */}
          <path
            d="M138 66 C122 36, 90 28, 66 56"
            stroke={primary}
            strokeWidth="1.4"
          />
          <circle cx="64" cy="58" r="10" fill={primary} fillOpacity="0.16" />
          <circle cx="64" cy="58" r="4" fill={primary} />
          <line x1="64" y1="44" x2="64" y2="30" stroke="rgba(255,255,255,0.4)" strokeWidth="0.8" />
          <text x="70" y="34" fill="rgba(255,255,255,0.65)" fontSize="7.5" fontFamily="monospace">
            ESCA 490NM
          </text>
          {/* Eye & Fin Rays */}
          <circle cx="136" cy="84" r="3.5" stroke={primary} strokeWidth="1" />
          <path d="M214 96 L236 86 M214 102 L238 102 M214 108 L234 116" stroke={primary} strokeOpacity="0.55" />
        </g>
      )}

      {id === "bathynomus-giganteus" && (
        <g>
          {/* Cephalon & Antennae */}
          <path
            d="M96 90 C96 68, 118 58, 134 62 L134 118 C118 122, 96 112, 96 90 Z"
            fill={softFill}
            stroke={primary}
            strokeWidth="1.4"
          />
          <path
            d="M100 78 C72 64, 50 56, 32 54 M100 102 C72 116, 50 124, 32 126"
            stroke={primary}
            strokeWidth="1.1"
          />
          {/* 7 Articulated Pereonite Armor Plates */}
          {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
            const x = 136 + idx * 17;
            const halfH = 31 - Math.abs(idx - 2.5) * 1.6;
            return (
              <path
                key={idx}
                d={`M${x} ${90 - halfH} L${x + 14} ${90 - halfH + 2} L${x + 14} ${90 + halfH - 2} L${x} ${90 + halfH} Z`}
                fill="rgba(0, 240, 255, 0.06)"
                stroke={primary}
                strokeWidth="1.1"
              />
            );
          })}
          {/* Pleotelson Shield + Uropods */}
          <path
            d="M256 66 C284 68, 304 78, 308 90 C304 102, 284 112, 256 114 Z"
            fill={softFill}
            stroke={primary}
            strokeWidth="1.4"
          />
          <path d="M306 84 L326 76 M306 96 L326 104" stroke={primary} strokeWidth="1.2" />
          {/* Walking Pereopods */}
          {[142, 162, 182, 202, 222, 242].map((lx) => (
            <g key={lx} stroke={primary} strokeOpacity="0.55" strokeWidth="1">
              <path d={`M${lx} 59 L${lx - 4} 46 L${lx - 11} 42`} />
              <path d={`M${lx} 121 L${lx - 4} 134 L${lx - 11} 138`} />
            </g>
          ))}
        </g>
      )}

      {id === "pseudoliparis-swirei" && (
        <g>
          {/* Translucent Gelatinous Fin Ribbon */}
          <path
            d="M126 68 C178 46, 256 62, 316 90 C256 118, 178 134, 126 112"
            fill={softFill}
            stroke={primary}
            strokeOpacity="0.55"
            strokeDasharray="4 3"
            strokeWidth="1.1"
          />
          {/* Tadpole Core Body */}
          <path
            d="M66 90 C66 64, 102 58, 138 68 C186 80, 246 84, 316 90 C246 96, 186 100, 138 112 C102 122, 66 116, 66 90 Z"
            fill="rgba(3, 12, 28, 0.78)"
            stroke={primary}
            strokeWidth="1.5"
          />
          {/* Unfused Cranial Cartilage & Spine Callout */}
          <path
            d="M104 90 L292 90"
            stroke={primary}
            strokeOpacity="0.45"
            strokeDasharray="2 3"
            strokeWidth="1"
          />
          <circle cx="88" cy="84" r="3" fill={primary} />
          <circle cx="114" cy="90" r="14" stroke={primary} strokeOpacity="0.4" strokeDasharray="3 3" />
          <path d="M114 76 L114 42 L152 42" stroke="rgba(255,255,255,0.4)" strokeWidth="0.8" />
          <text x="156" y="45" fill="rgba(255,255,255,0.65)" fontSize="7.5" fontFamily="monospace">
            TMAO 386 MMOL/KG
          </text>
        </g>
      )}

      {id === "bathyscaphe-trieste" && (
        <g>
          {/* Upper Gasoline Buoyancy Float Hull */}
          <path
            d="M66 68 L286 68 C306 68, 316 80, 316 88 C316 96, 306 104, 286 104 L66 104 C48 104, 42 96, 42 86 C42 76, 48 68, 66 68 Z"
            fill={softFill}
            stroke={primary}
            strokeWidth="1.5"
          />
          {/* Internal Float Compartments */}
          {[96, 134, 176, 218, 256].map((x) => (
            <line
              key={x}
              x1={x}
              y1="68"
              x2={x}
              y2="104"
              stroke={primary}
              strokeOpacity="0.35"
              strokeDasharray="3 3"
            />
          ))}
          {/* Conning Sail & Access Trunk */}
          <path d="M168 68 L172 48 L194 48 L198 68" stroke={primary} strokeWidth="1.3" />
          <line x1="183" y1="104" x2="183" y2="118" stroke={primary} strokeWidth="2" />
          {/* Suspended Krupp-Steel Personnel Sphere */}
          <circle
            cx="183"
            cy="132"
            r="16"
            fill="rgba(3, 12, 28, 0.9)"
            stroke={primary}
            strokeWidth="1.8"
          />
          <circle cx="183" cy="132" r="10" stroke="rgba(255,255,255,0.35)" strokeDasharray="2 2" />
          {/* Ballast Hoppers */}
          <path d="M132 104 L142 124 L156 124 L158 104" stroke="rgba(255,255,255,0.5)" strokeWidth="1.1" />
          <path d="M208 104 L210 124 L224 124 L234 104" stroke="rgba(255,255,255,0.5)" strokeWidth="1.1" />
          <text x="58" y="89" fill="rgba(255,255,255,0.55)" fontSize="7.5" fontFamily="monospace">
            85,000L GASOLINE FLOAT
          </text>
        </g>
      )}

      {id === "deepsea-challenger" && (
        <g>
          {/* Vertical Torpedo Orientation (Rotated Horizontal for Technical Schematic or Vertical Axis) */}
          {/* Vertical Torpedo Hull */}
          <path
            d="M164 24 C164 16, 196 16, 196 24 L200 132 C200 144, 192 152, 180 152 C168 152, 160 144, 160 132 Z"
            fill={softFill}
            stroke={primary}
            strokeWidth="1.5"
          />
          {/* Dorsal Stabilizer Fin & Top Boom */}
          <path d="M196 32 L222 44 L222 72 L198 78" stroke={primary} strokeWidth="1.2" />
          <path d="M160 124 L126 116 L126 144 L160 140" stroke="rgba(255,255,255,0.55)" strokeWidth="1.1" />
          {/* Pilot Steel Sphere at Base */}
          <circle
            cx="180"
            cy="134"
            r="12"
            fill="rgba(3, 12, 28, 0.9)"
            stroke={primary}
            strokeWidth="1.7"
          />
          <circle cx="180" cy="134" r="5" stroke="rgba(255,255,255,0.5)" />
          {/* Syntactic Foam Section Ticks */}
          <line x1="163" y1="54" x2="197" y2="54" stroke={primary} strokeOpacity="0.4" />
          <line x1="162" y1="84" x2="198" y2="84" stroke={primary} strokeOpacity="0.4" />
          <line x1="161" y1="112" x2="199" y2="112" stroke={primary} strokeOpacity="0.4" />
          {/* Dimension Callouts */}
          <line x1="238" y1="20" x2="238" y2="152" stroke="rgba(255,255,255,0.35)" strokeWidth="0.9" />
          <line x1="233" y1="20" x2="243" y2="20" stroke="rgba(255,255,255,0.35)" />
          <line x1="233" y1="152" x2="243" y2="152" stroke="rgba(255,255,255,0.35)" />
          <text x="246" y="88" fill="rgba(255,255,255,0.65)" fontSize="7.5" fontFamily="monospace">
            7.3M VERTICAL
          </text>
        </g>
      )}
    </svg>
  );
}
