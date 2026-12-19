/**
 * Deterministic 2D hash & layered FBM / ridged noise utilities
 * for procedural Mariana Trench canyon walls and /sonar bathymetric heightmap.
 */

function fract(x: number): number {
  return x - Math.floor(x);
}

function hash2(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return fract(n);
}

export function noise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;

  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2D(x: number, y: number, octaves = 5): number {
  let value = 0;
  let amplitude = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * (noise2D(x * freq, y * freq) * 2 - 1);
    freq *= 2.04;
    amplitude *= 0.5;
  }
  return value;
}

export function ridgedFbm2D(x: number, y: number, octaves = 5): number {
  let value = 0;
  let amplitude = 0.5;
  let freq = 1;
  let weight = 1;
  for (let i = 0; i < octaves; i++) {
    let signal = 1 - Math.abs(noise2D(x * freq, y * freq) * 2 - 1);
    signal *= signal;
    signal *= weight;
    weight = Math.max(0, Math.min(1, signal * 1.8));
    value += signal * amplitude;
    freq *= 2.12;
    amplitude *= 0.5;
  }
  return value;
}

/**
 * Shared bathymetric heightfield for the /sonar 3D Mariana Trench Atlas.
 * Input coordinates nx, nz are normalized in [-1, 1].
 * Returns world Y elevation (trench floor down to ~-13.5, ridges up to ~+6.5)
 * and approximate depth in meters [1200 .. 10984].
 */
export function sampleTrenchElevation(nx: number, nz: number): {
  y: number;
  depthMeters: number;
  thermalIntensity: number;
} {
  // Crescent subduction arc curving from North-West to South
  const arcCenterX = 0.24 * Math.sin(nz * 1.55 + 0.35) - 0.08 * nz;
  const distFromTrench = Math.abs(nx - arcCenterX);

  // Main trench trough (steep inner wall, broad outer abyssal rise)
  const troughWidth = 0.28 + 0.06 * Math.cos(nz * 2.1);
  const trough = Math.exp(-Math.pow(distFromTrench / troughWidth, 2.05));

  // Secondary Challenger Deep southern sub-basin depression
  const challengerDist = Math.hypot(nx - (arcCenterX + 0.04), nz - 0.58);
  const challengerBowl = Math.exp(-Math.pow(challengerDist / 0.24, 2.0)) * 0.42;

  // Sirena Deep eastern sub-basin depression
  const sirenaDist = Math.hypot(nx - (arcCenterX - 0.09), nz - 0.14);
  const sirenaBowl = Math.exp(-Math.pow(sirenaDist / 0.2, 2.0)) * 0.32;

  // Nero Deep northern depression
  const neroDist = Math.hypot(nx - (arcCenterX - 0.04), nz + 0.54);
  const neroBowl = Math.exp(-Math.pow(neroDist / 0.21, 2.0)) * 0.24;

  // Seamount / Champagne Vent ridge on the western arc flank
  const seamountDist = Math.hypot(nx + 0.36, nz - 0.24);
  const seamount = Math.exp(-Math.pow(seamountDist / 0.22, 2.0)) * 5.2;

  // Multi-scale geological ridges & basalt scarps
  const ridgeNoise = ridgedFbm2D(nx * 2.8 + 4.1, nz * 2.8 - 1.7, 5);
  const detailNoise = fbm2D(nx * 6.5 - 2.3, nz * 6.5 + 3.4, 4);

  // Asymmetric plate profile: Mariana forearc (left) rises steeper than Pacific plate (right)
  const forearcSlope = nx < arcCenterX ? Math.min(1, (arcCenterX - nx) * 1.15) * 3.4 : 0;
  const outerRise = nx > arcCenterX ? Math.min(1, (nx - arcCenterX) * 0.9) * 1.9 : 0;

  const baseHeight =
    forearcSlope +
    outerRise +
    seamount +
    ridgeNoise * (2.6 - trough * 1.45) +
    detailNoise * 0.55 -
    trough * 10.6 -
    challengerBowl * 3.6 -
    sirenaBowl * 2.4 -
    neroBowl * 1.8;

  // Clamp elevation into clean world units [-13.5, +8.5]
  const y = Math.max(-13.5, Math.min(8.5, baseHeight));

  // Map elevation to realistic oceanic depth [1,200m .. 10,984m]
  const normDepth = Math.max(0, Math.min(1, (6.2 - y) / 18.8));
  const depthMeters = Math.round(1200 + normDepth * (10984 - 1200));

  // Thermal signature concentrates in deepest fault fissures + Champagne Vent seamount
  const fissureGlow = Math.max(0, (trough - 0.55) / 0.45) * 0.75 + challengerBowl * 0.85;
  const ventGlow = Math.exp(-Math.pow(seamountDist / 0.14, 2.0)) * 0.95;
  const thermalIntensity = Math.max(0, Math.min(1, Math.max(fissureGlow, ventGlow)));

  return { y, depthMeters, thermalIntensity };
}
