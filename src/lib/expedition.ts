export interface OceanZonePalette {
  highlightColor: number;
  midtoneColor: number;
  lowlightColor: number;
  baseColor: number;
}

export interface OceanZone {
  id: string;
  sectionId: string;
  indexLabel: string;
  name: string;
  subtitle: string;
  depthLabel: string;
  depthStart: number;
  depthEnd: number;
  bookmarkDepth: number;
  /** Scroll progress [0, 1] where this zone begins / anchors */
  scrollStop: number;
  palette: OceanZonePalette;
}

export const OCEAN_ZONES: OceanZone[] = [
  {
    id: "epipelagic",
    sectionId: "zone-epipelagic",
    indexLabel: "01",
    name: "EPIPELAGIC",
    subtitle: "SUNLIGHT ZONE",
    depthLabel: "0m",
    depthStart: 0,
    depthEnd: 200,
    bookmarkDepth: 0,
    scrollStop: 0.0,
    palette: {
      highlightColor: 0x7ceeff,
      midtoneColor: 0x0e7490,
      lowlightColor: 0x0a2463,
      baseColor: 0x061838,
    },
  },
  {
    id: "mesopelagic",
    sectionId: "zone-mesopelagic",
    indexLabel: "02",
    name: "MESOPELAGIC",
    subtitle: "TWILIGHT ZONE",
    depthLabel: "200m",
    depthStart: 200,
    depthEnd: 1000,
    bookmarkDepth: 200,
    scrollStop: 0.22,
    palette: {
      highlightColor: 0x1d4ed8,
      midtoneColor: 0x0f172a,
      lowlightColor: 0x060d24,
      baseColor: 0x030712,
    },
  },
  {
    id: "bathypelagic",
    sectionId: "zone-bathypelagic",
    indexLabel: "03",
    name: "BATHYPELAGIC",
    subtitle: "MIDNIGHT ZONE",
    depthLabel: "1,000m",
    depthStart: 1000,
    depthEnd: 4000,
    bookmarkDepth: 1000,
    scrollStop: 0.45,
    palette: {
      highlightColor: 0x00f0ff,
      midtoneColor: 0x051025,
      lowlightColor: 0x020612,
      baseColor: 0x010308,
    },
  },
  {
    id: "abyssopelagic",
    sectionId: "zone-abyssopelagic",
    indexLabel: "04",
    name: "ABYSSOPELAGIC",
    subtitle: "ABYSSAL ZONE",
    depthLabel: "4,000m",
    depthStart: 4000,
    depthEnd: 6000,
    bookmarkDepth: 4000,
    scrollStop: 0.72,
    palette: {
      highlightColor: 0x0a2e4a,
      midtoneColor: 0x020610,
      lowlightColor: 0x010206,
      baseColor: 0x000103,
    },
  },
  {
    id: "hadalpelagic",
    sectionId: "zone-hadalpelagic",
    indexLabel: "05",
    name: "HADALPELAGIC",
    subtitle: "CHALLENGER DEEP",
    depthLabel: "10,984m",
    depthStart: 6000,
    depthEnd: 10984,
    bookmarkDepth: 10984,
    scrollStop: 1.0,
    palette: {
      highlightColor: 0x00f0ff,
      midtoneColor: 0x3b1308,
      lowlightColor: 0x020408,
      baseColor: 0x000000,
    },
  },
];

/** Deepest hydrothermal inflection stop right before Challenger Deep floor */
const HYDROTHERMAL_STOP: OceanZonePalette = {
  highlightColor: 0x3b1308,
  midtoneColor: 0x020408,
  lowlightColor: 0x000000,
  baseColor: 0x000000,
};

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function lerpNumber(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpHexColor(hexA: number, hexB: number, t: number): number {
  const k = clamp01(t);
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;

  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;

  const r = Math.round(rA + (rB - rA) * k);
  const g = Math.round(gA + (gB - gA) * k);
  const b = Math.round(bA + (bB - bA) * k);

  return (r << 16) | (g << 8) | b;
}

/**
 * Computes interpolated Vanta Fog palette at normalized descent progress [0, 1].
 * Progress stops: 0.00 (0m), 0.22 (200m), 0.45 (1,000m), 0.72 (4,000m), 0.90 (8,500m), 1.00 (10,984m).
 */
export function getPaletteAtProgress(progress: number): OceanZonePalette {
  const p = clamp01(progress);

  const stops: Array<{ p: number; palette: OceanZonePalette }> = [
    { p: OCEAN_ZONES[0].scrollStop, palette: OCEAN_ZONES[0].palette },
    { p: OCEAN_ZONES[1].scrollStop, palette: OCEAN_ZONES[1].palette },
    { p: OCEAN_ZONES[2].scrollStop, palette: OCEAN_ZONES[2].palette },
    { p: OCEAN_ZONES[3].scrollStop, palette: OCEAN_ZONES[3].palette },
    {
      p: 0.88,
      palette: {
        highlightColor: 0x00f0ff,
        midtoneColor: 0x020408,
        lowlightColor: 0x000000,
        baseColor: 0x000000,
      },
    },
    {
      p: 1.0,
      palette: {
        highlightColor: 0x00f0ff,
        midtoneColor: HYDROTHERMAL_STOP.highlightColor,
        lowlightColor: 0x020408,
        baseColor: 0x000000,
      },
    },
  ];

  for (let i = 0; i < stops.length - 1; i++) {
    const curr = stops[i];
    const next = stops[i + 1];
    if (p >= curr.p && p <= next.p) {
      const localT = (p - curr.p) / Math.max(0.0001, next.p - curr.p);
      return {
        highlightColor: lerpHexColor(curr.palette.highlightColor, next.palette.highlightColor, localT),
        midtoneColor: lerpHexColor(curr.palette.midtoneColor, next.palette.midtoneColor, localT),
        lowlightColor: lerpHexColor(curr.palette.lowlightColor, next.palette.lowlightColor, localT),
        baseColor: lerpHexColor(curr.palette.baseColor, next.palette.baseColor, localT),
      };
    }
  }

  return stops[stops.length - 1].palette;
}

/**
 * Piecewise bathymetric depth mapping aligned to the 5 chapter scroll anchors.
 */
export function getDepthAtProgress(progress: number): number {
  const p = clamp01(progress);
  const anchors: Array<[number, number]> = [
    [0.0, 0],
    [0.22, 200],
    [0.45, 1000],
    [0.72, 4000],
    [1.0, 10984],
  ];

  for (let i = 0; i < anchors.length - 1; i++) {
    const [p0, d0] = anchors[i];
    const [p1, d1] = anchors[i + 1];
    if (p >= p0 && p <= p1) {
      const t = (p - p0) / (p1 - p0);
      return d0 + (d1 - d0) * t;
    }
  }
  return 10984;
}

export function getProgressForDepth(depth: number): number {
  const anchors: Array<[number, number]> = [
    [0.0, 0],
    [0.22, 200],
    [0.45, 1000],
    [0.72, 4000],
    [1.0, 10984],
  ];

  for (let i = 0; i < anchors.length - 1; i++) {
    const [p0, d0] = anchors[i];
    const [p1, d1] = anchors[i + 1];
    if (depth >= d0 && depth <= d1) {
      const t = (depth - d0) / (d1 - d0);
      return p0 + (p1 - p0) * t;
    }
  }
  return depth >= 10984 ? 1 : 0;
}

export interface TelemetrySnapshot {
  depth: number;
  depthFormatted: string;
  pressure: number;
  pressureFormatted: string;
  temperature: number;
  temperatureFormatted: string;
  hullStress: number;
  hullStressFormatted: string;
  statusLabel: "NOMINAL" | "ELEVATED" | "CRITICAL";
  isCritical: boolean;
  zone: OceanZone;
}

export function computeTelemetry(depthMeters: number): TelemetrySnapshot {
  const d = Math.max(0, Math.min(10984, depthMeters));

  // Pressure: 1.0 ATM at surface to 1,086.0 ATM at 10,984m
  const pressure = 1.0 + (d / 10984) * 1085.0;

  // Realistic ocean thermocline: rapid drop 24.2 -> 4.0 C in first 1,000m, then 4.0 -> 1.4 C
  let temperature: number;
  if (d <= 1000) {
    const t = d / 1000;
    temperature = 24.2 - 20.2 * Math.pow(t, 0.72);
  } else {
    const t = (d - 1000) / 9984;
    temperature = 4.0 - 2.6 * Math.pow(t, 0.85);
  }

  // Hull stress: 0.0% -> 89.4% at 10,984m
  const hullStress = (d / 10984) * 89.4;
  const isCritical = d >= 8000;
  const statusLabel: TelemetrySnapshot["statusLabel"] = isCritical
    ? "CRITICAL"
    : d >= 4000
      ? "ELEVATED"
      : "NOMINAL";

  const zone =
    d < 200
      ? OCEAN_ZONES[0]
      : d < 1000
        ? OCEAN_ZONES[1]
        : d < 4000
          ? OCEAN_ZONES[2]
          : d < 6000
            ? OCEAN_ZONES[3]
            : OCEAN_ZONES[4];

  const roundedDepth = Math.round(d);
  const depthFormatted = `${String(roundedDepth).padStart(5, "0").replace(/^(\d{2})(\d{3})$/, "$1,$2")} M`;
  const pressureFormatted = `${pressure.toLocaleString("en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} ATM`;
  const temperatureFormatted = `${temperature.toFixed(1)} °C`;
  const hullStressFormatted = `${hullStress.toFixed(1)}% ${statusLabel}`;

  return {
    depth: d,
    depthFormatted,
    pressure,
    pressureFormatted,
    temperature,
    temperatureFormatted,
    hullStress,
    hullStressFormatted,
    statusLabel,
    isCritical,
    zone,
  };
}

export function getRouteFixedProgress(pathname: string): number | null {
  if (pathname === "/sonar") return 0.56;
  if (pathname === "/archive") return 0.48;
  if (pathname === "/vessel") return 0.78;
  return null;
}
