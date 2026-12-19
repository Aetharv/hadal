export type VesselHotspotId =
  | "pressure-sphere"
  | "syntactic-foam"
  | "floodlight-array"
  | "thruster-pods";

export type VesselRenderMode = "TITANIUM" | "XRAY";

export interface VesselHotspot {
  id: VesselHotspotId;
  code: string;
  label: string;
  title: string;
  subsystem: string;
  /** Local position inside the corresponding movable CAD group */
  localAnchor: [number, number, number];
  /** Camera framing position when focused */
  cameraPos: [number, number, number];
  /** OrbitControls target when focused */
  cameraTarget: [number, number, number];
  summary: string;
  metrics: Array<{ label: string; value: string }>;
}

export const VESSEL_HOTSPOTS: VesselHotspot[] = [
  {
    id: "pressure-sphere",
    code: "CAD-01 // CORE HULL",
    label: "PRESSURE SPHERE",
    title: "TI-6AL-4V PRESSURE SPHERE",
    subsystem: "PERSONNEL & AVIONICS CORE",
    localAnchor: [0, 0.15, 0.96],
    cameraPos: [3.2, 1.35, 4.35],
    cameraTarget: [0, 0.05, 0.85],
    summary:
      "Electron-beam welded Grade 5 titanium personnel sphere precision-machined to ±0.2 mm sphericity. Houses dual crew couches, life-support scrubbers, and recessed conical acrylic viewport.",
    metrics: [
      { label: "ALLOY SPEC", value: "TI-6AL-4V ELI" },
      { label: "WALL THICKNESS", value: "90 MM FORGED" },
      { label: "CRUSH RATING", value: "1,380 ATM / 14,000 M" },
      { label: "ELASTIC SHRINK", value: "2.1 MM @ 10,984 M" },
    ],
  },
  {
    id: "syntactic-foam",
    code: "CAD-02 // BUOYANCY SHELL",
    label: "SYNTACTIC FOAM",
    title: "ISOFLOAT SYNTACTIC FOAM MATRIX",
    subsystem: "HYDRODYNAMIC FAIRING & BALLAST",
    localAnchor: [0, 0.98, -0.35],
    cameraPos: [4.85, 2.75, 3.55],
    cameraTarget: [0, 0.3, -0.25],
    summary:
      "Matte carbon-armored outer hydrodynamic shell encapsulating custom ISOFLOAT hollow borosilicate microsphere blocks. Delivers +4,850 kgf positive buoyancy without compressible air voids.",
    metrics: [
      { label: "MATRIX DENSITY", value: "0.52 G/CM³" },
      { label: "POSITIVE LIFT", value: "+4,850 KGF NET" },
      { label: "ARMOR CLADDING", value: "CARBON / OBSIDIAN COMPOSITE" },
      { label: "DROP BALLAST", value: "2× 420 KG SACRIFICIAL STEEL" },
    ],
  },
  {
    id: "floodlight-array",
    code: "CAD-03 // OPTICS & ARM",
    label: "FLOODLIGHT ARRAY",
    title: "FORWARD LED MATRIX & SAMPLER",
    subsystem: "FORWARD ILLUMINATION & SAMPLER",
    localAnchor: [0, 0.88, 2.25],
    cameraPos: [2.75, 1.55, 5.25],
    cameraTarget: [0, 0.45, 1.95],
    summary:
      "Quad-emitter 5,600K sapphire-windowed LED boom paired with a 3-DOF hydraulic titanium manipulator arm for collecting hadal sediment cores, amphipod traps, and vent sulfides.",
    metrics: [
      { label: "TOTAL OUTPUT", value: "96,000 LUMENS (4× 24K)" },
      { label: "OPTICAL LENS", value: "SYNTHETIC SAPPHIRE DOME" },
      { label: "SAMPLING ARM", value: "3-DOF HYDRAULIC CLAW" },
      { label: "BUS DRAW", value: "1.2 KW // 48V LIFEPO4" },
    ],
  },
  {
    id: "thruster-pods",
    code: "CAD-04 // PROPULSION",
    label: "THRUSTER PODS",
    title: "VECTORED KORT-NOZZLE THRUSTERS",
    subsystem: "VECTORED KORT-NOZZLE DRIVES",
    localAnchor: [1.68, 0.12, -1.05],
    cameraPos: [4.65, 1.35, -3.55],
    cameraTarget: [1.1, 0.08, -0.95],
    summary:
      "Dual port/starboard gimbaled Kort-nozzle rim thrusters backed by pressure-compensated oil-filled brushless motors. Provides precision hover station-keeping near active hydrothermal chimneys.",
    metrics: [
      { label: "DRIVE TOPOLOGY", value: "6× OIL-COMPENSATED BLDC" },
      { label: "VECTOR RANGE", value: "±45° AZIMUTH GIMBAL" },
      { label: "CRUISE / DESCENT", value: "2.4 KTS / 1.8 KTS VERT" },
      { label: "ENDURANCE", value: "14 HRS CONTINUOUS DIVE" },
    ],
  },
];
