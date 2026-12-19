import { sampleTrenchElevation } from "./terrainNoise";

export interface SonarLandmark {
  id: string;
  name: string;
  code: string;
  coords: string;
  depthMeters: number;
  depthLabel: string;
  pressureAtm: string;
  zoneId: string;
  zoneLabel: string;
  /** Normalized terrain coordinates in [-1, 1] */
  nx: number;
  nz: number;
  /** World-space pin position derived from terrain heightfield */
  worldPos: [number, number, number];
  /** Camera position to frame this landmark on focus */
  cameraOffset: [number, number, number];
  geologicalNotes: string;
  elevationProfile: number[];
}

const ATLAS_HALF_EXTENT = 28;

function makeLandmark(
  spec: Omit<SonarLandmark, "worldPos" | "elevationProfile">,
): SonarLandmark {
  const { y } = sampleTrenchElevation(spec.nx, spec.nz);
  const wx = spec.nx * ATLAS_HALF_EXTENT;
  const wz = spec.nz * ATLAS_HALF_EXTENT;

  // Sample an 11-point cross-section profile across X centered at this landmark's Z
  const elevationProfile: number[] = [];
  for (let i = 0; i < 11; i++) {
    const sampleNx = Math.max(-0.95, Math.min(0.95, spec.nx + (i - 5) * 0.12));
    const sample = sampleTrenchElevation(sampleNx, spec.nz);
    // Normalize into [0, 1] height for mini SVG sparkline
    elevationProfile.push(Math.max(0.05, Math.min(0.95, (sample.y + 13.5) / 22.0)));
  }

  return {
    ...spec,
    worldPos: [wx, y, wz],
    elevationProfile,
  };
}

export const SONAR_LANDMARKS: SonarLandmark[] = [
  makeLandmark({
    id: "challenger-deep",
    name: "CHALLENGER DEEP",
    code: "BMK-01 // HADAL AXIS",
    coords: "11°22'24\"N 142°35'30\"E",
    depthMeters: 10984,
    depthLabel: "10,984 M",
    pressureAtm: "1,086.0 ATM",
    zoneId: "hadalpelagic",
    zoneLabel: "HADALPELAGIC",
    nx: 0.2,
    nz: 0.58,
    cameraOffset: [12, 12, 16],
    geologicalNotes:
      "Southernmost trough of the Mariana subduction trench and the deepest surveyed point in Earth's oceans. Three sediment-draped sub-basins cut into the bending Pacific plate under extreme hydrostatic compression.",
  }),
  makeLandmark({
    id: "sirena-deep",
    name: "SIRENA DEEP",
    code: "BMK-02 // SUBDUCTION ARC",
    coords: "12°03'40\"N 144°34'50\"E",
    depthMeters: 10714,
    depthLabel: "10,714 M",
    pressureAtm: "1,059.3 ATM",
    zoneId: "hadalpelagic",
    zoneLabel: "HADALPELAGIC",
    nx: 0.02,
    nz: 0.14,
    cameraOffset: [13, 13, 15],
    geologicalNotes:
      "Second deepest basin in the Mariana system, 200 km east of Challenger Deep. Steep fault scarps expose mantle peridotite and drive serpentinite mud diapirism.",
  }),
  makeLandmark({
    id: "horizon-deep",
    name: "HORIZON DEEP",
    code: "BMK-03 // ABYSSAL BASIN",
    coords: "11°41'12\"N 143°52'18\"E",
    depthMeters: 10800,
    depthLabel: "10,800 M",
    pressureAtm: "1,067.8 ATM",
    zoneId: "hadalpelagic",
    zoneLabel: "HADALPELAGIC",
    nx: 0.34,
    nz: 0.36,
    cameraOffset: [14, 14, 14],
    geologicalNotes:
      "Deep abyssal reference trough named after the 1952 Scripps R/V Horizon expedition (comparable to the Tonga Trench Horizon Deep at 10,800m). Exhibits sharp pelagic fault benches.",
  }),
  makeLandmark({
    id: "champagne-vent",
    name: "CHAMPAGNE VENT",
    code: "BMK-04 // HYDROTHERMAL SEAMOUNT",
    coords: "21°47'00\"N 143°52'30\"E",
    depthMeters: 1604,
    depthLabel: "1,604 M",
    pressureAtm: "160.2 ATM",
    zoneId: "bathypelagic",
    zoneLabel: "BATHYPELAGIC",
    nx: -0.36,
    nz: 0.24,
    cameraOffset: [11, 10, 14],
    geologicalNotes:
      "Active submarine volcanic arc ridge venting 103 °C plumes of liquid carbon dioxide droplets and molten sulfur pools along the western Mariana back-arc flank.",
  }),
  makeLandmark({
    id: "nero-deep",
    name: "NERO DEEP",
    code: "BMK-05 // HISTORICAL SOUNDING",
    coords: "12°43'10\"N 145°18'20\"E",
    depthMeters: 9660,
    depthLabel: "9,660 M",
    pressureAtm: "955.2 ATM",
    zoneId: "hadalpelagic",
    zoneLabel: "HADALPELAGIC",
    nx: -0.18,
    nz: -0.54,
    cameraOffset: [13, 14, 16],
    geologicalNotes:
      "Site of the 1899 USS Nero cable-survey wire sounding (9,660 meters), the earliest confirmation of hadal depths exceeding 9 kilometers along the northern Mariana bench.",
  }),
];
