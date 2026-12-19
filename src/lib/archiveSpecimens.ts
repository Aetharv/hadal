export type ArchiveFilterId =
  | "ALL"
  | "TWILIGHT"
  | "MIDNIGHT"
  | "ABYSSAL"
  | "HADAL"
  | "VESSELS";

export interface ArchiveFilterTab {
  id: ArchiveFilterId;
  label: string;
}

export const ARCHIVE_FILTERS: ArchiveFilterTab[] = [
  { id: "ALL", label: "ALL" },
  { id: "TWILIGHT", label: "TWILIGHT (200M+)" },
  { id: "MIDNIGHT", label: "MIDNIGHT (1,000M+)" },
  { id: "ABYSSAL", label: "ABYSSAL (4,000M+)" },
  { id: "HADAL", label: "HADAL (6,000M+)" },
  { id: "VESSELS", label: "VESSELS" },
];

export type SpecimenIllustrationId =
  | "architeuthis-dux"
  | "melanocetus-johnsonii"
  | "bathynomus-giganteus"
  | "pseudoliparis-swirei"
  | "bathyscaphe-trieste"
  | "deepsea-challenger";

export interface TelemetryMetric {
  label: string;
  valueLabel: string;
  pct: number;
  tone?: "cyan" | "amber";
}

export interface ArchiveEntry {
  id: SpecimenIllustrationId;
  code: string;
  scientificName: string;
  commonName: string;
  subtitle: string;
  kind: "SPECIMEN" | "VESSEL";
  zoneTag: string;
  filters: ArchiveFilterId[];
  depthMeters: number;
  depthLabel: string;
  pressureRating: string;
  temperature: string;
  summary: string;
  telemetryBars: TelemetryMetric[];
  specs: Array<{ label: string; value: string }>;
  fieldLog: string;
}

export const ARCHIVE_ENTRIES: ArchiveEntry[] = [
  {
    id: "architeuthis-dux",
    code: "BIO-208 // CEPHALOPODA",
    scientificName: "Architeuthis dux",
    commonName: "Giant Squid",
    subtitle: "Mesopelagic Apex Cephalopod",
    kind: "SPECIMEN",
    zoneTag: "TWILIGHT",
    filters: ["ALL", "TWILIGHT"],
    depthMeters: 450,
    depthLabel: "450 M",
    pressureRating: "46.0 ATM",
    temperature: "8.2 °C",
    summary:
      "Solitary abyssal predator wielding the largest eyes in the animal kingdom (27 cm diameter), tuned to resolve faint bioluminescent wakes stirred by sperm whales at mesopelagic twilight.",
    telemetryBars: [
      { label: "HYDROSTATIC TOLERANCE", valueLabel: "100 ATM MAX", pct: 34, tone: "cyan" },
      { label: "OCULAR SENSITIVITY", valueLabel: "27 CM PHOTORECEPTOR", pct: 96, tone: "cyan" },
      { label: "AMMONIUM BUOYANCY", valueLabel: "NEUTRAL 450M", pct: 78, tone: "cyan" },
      { label: "METABOLIC EFFICIENCY", valueLabel: "HEMOCYANIN O2", pct: 64, tone: "cyan" },
    ],
    specs: [
      { label: "CLASSIFICATION", value: "ARCHITEUTHIDAE // CEPHALOPODA" },
      { label: "MAX LENGTH", value: "13.0 M (FEEDING TENTACLES)" },
      { label: "EYE DIAMETER", value: "270 MM // DINNER-PLATE LENS" },
      { label: "BUOYANCY MECHANISM", value: "NH4CL MUSCLE VACUOLES" },
      { label: "PRIMARY HABITAT", value: "200 — 1,000 M TWILIGHT" },
    ],
    fieldLog:
      "Acoustic tracking off Chichijima recorded a 450m ambush glide; dual tentacular clubs snap forward in 40 milliseconds with serrated chitinous sucker rings.",
  },
  {
    id: "melanocetus-johnsonii",
    code: "BIO-412 // LOPHIIFORMES",
    scientificName: "Melanocetus johnsonii",
    commonName: "Humpback Anglerfish",
    subtitle: "Bathypelagic Ambush Predator",
    kind: "SPECIMEN",
    zoneTag: "MIDNIGHT",
    filters: ["ALL", "MIDNIGHT"],
    depthMeters: 2000,
    depthLabel: "2,000 M",
    pressureRating: "199.7 ATM",
    temperature: "2.9 °C",
    summary:
      "Ultra-black dermal melanosomes absorb 99.95% of ambient bioluminescent photons while symbiotic Aliivibrio bacteria illuminate its dorsal esca lure in total bathypelagic darkness.",
    telemetryBars: [
      { label: "HYDROSTATIC TOLERANCE", valueLabel: "450 ATM MAX", pct: 58, tone: "cyan" },
      { label: "LIGHT ABSORPTION", valueLabel: "99.95% ULTRA-BLACK", pct: 99, tone: "cyan" },
      { label: "ESCA EMISSION", valueLabel: "490 NM CYAN-BLUE", pct: 84, tone: "cyan" },
      { label: "JAW DISTENSION", valueLabel: "2.1X BODY VOLUME", pct: 91, tone: "amber" },
    ],
    specs: [
      { label: "CLASSIFICATION", value: "MELANOCETIDAE // ANGLERFISH" },
      { label: "FEMALE LENGTH", value: "180 MM (DWARF MALE 28 MM)" },
      { label: "SYMBIOTIC LURE", value: "ALIIVIBRIO PHOTOBACTERIA" },
      { label: "DENTITION", value: "INWARD-HINGED TRANSLUCENT FANGS" },
      { label: "PRIMARY HABITAT", value: "1,000 — 3,200 M MIDNIGHT" },
    ],
    fieldLog:
      "ROV observation at 2,000m confirmed zero specular reflection off skin surfaces even under 20,000-lumen floodlight sweeps—only the glowing esca tip betrays position.",
  },
  {
    id: "bathynomus-giganteus",
    code: "BIO-504 // ISOPODA",
    scientificName: "Bathynomus giganteus",
    commonName: "Giant Isopod",
    subtitle: "Abyssal Benthic Scavenger",
    kind: "SPECIMEN",
    zoneTag: "MIDNIGHT",
    filters: ["ALL", "MIDNIGHT"],
    depthMeters: 2140,
    depthLabel: "2,140 M",
    pressureRating: "213.6 ATM",
    temperature: "2.7 °C",
    summary:
      "Deep-sea gigantism crustacean armored with seven articulated calcareous pereonites, capable of surviving years between whale-fall feeding events through extreme metabolic suppression.",
    telemetryBars: [
      { label: "HYDROSTATIC TOLERANCE", valueLabel: "250 ATM MAX", pct: 52, tone: "cyan" },
      { label: "EXOSKELETON ARMOR", valueLabel: "7 CALCIFIED PLATES", pct: 86, tone: "cyan" },
      { label: "FASTING ENDURANCE", valueLabel: "5+ YEARS DORMANT", pct: 95, tone: "cyan" },
      { label: "OPTICAL TAPETUM", valueLabel: "4,000 OMMATIDIA", pct: 72, tone: "cyan" },
    ],
    specs: [
      { label: "CLASSIFICATION", value: "CIROLANIDAE // CRUSTACEA" },
      { label: "MAX LENGTH", value: "500 MM (1.7 KG)" },
      { label: "RESPIRATION", value: "PLEOPOD GILL LAMELLAE" },
      { label: "SENSORY ARRAY", value: "DUAL ANTENNAE + COMPOUND EYES" },
      { label: "PRIMARY HABITAT", value: "500 — 2,140 M BENTHIC SLOPE" },
    ],
    fieldLog:
      "Recovered along cold benthic ooze at 2,140m. Reflective tapetum lucidum flashes pale blue-gold under oblique submersibles before curling into a defensive armored sphere.",
  },
  {
    id: "pseudoliparis-swirei",
    code: "BIO-817 // LIPARIDAE",
    scientificName: "Pseudoliparis swirei",
    commonName: "Mariana Snailfish",
    subtitle: "Deepest Verified Vertebrate",
    kind: "SPECIMEN",
    zoneTag: "HADAL",
    filters: ["ALL", "ABYSSAL", "HADAL"],
    depthMeters: 8178,
    depthLabel: "8,178 M",
    pressureRating: "813.0 ATM",
    temperature: "1.6 °C",
    summary:
      "Hadal vertebrate thriving near the physiological limit for osteichthyan fish. Replaces dense bone with open cartilage and saturates cells with TMAO piezolytes to prevent protein folding collapse.",
    telemetryBars: [
      { label: "HYDROSTATIC TOLERANCE", valueLabel: "840 ATM LIMIT", pct: 94, tone: "amber" },
      { label: "TMAO PIEZOLYTE", valueLabel: "386 MMOL/KG", pct: 98, tone: "amber" },
      { label: "SKELETAL FLEX", valueLabel: "UNFUSED CRANIUM", pct: 88, tone: "cyan" },
      { label: "AMPHIPOD PREDATION", valueLabel: "SUCTION FEEDING", pct: 76, tone: "cyan" },
    ],
    specs: [
      { label: "CLASSIFICATION", value: "LIPARIDAE // TELEOSTEI" },
      { label: "BODY LENGTH", value: "235 MM (TRANSLUCENT)" },
      { label: "BIOLOGICAL LIMIT", value: "~8,200 M TMAO OSMOLARITY CAP" },
      { label: "BUOYANCY", value: "NO SWIM BLADDER (LIPID GEL)" },
      { label: "PRIMARY HABITAT", value: "6,900 — 8,178 M MARIANA TRENCH" },
    ],
    fieldLog:
      "Baited free-fall lander cameras filmed dense schools feeding on Hirondellea gigas amphipods at 8,178m—zero bioluminescence, translucent rose-white tissue revealing internal viscera.",
  },
  {
    id: "bathyscaphe-trieste",
    code: "DSV-1960 // NEKTON",
    scientificName: "Bathyscaphe Trieste",
    commonName: "Bathyscaphe Trieste",
    subtitle: "1960 Historic Descent",
    kind: "VESSEL",
    zoneTag: "VESSEL",
    filters: ["ALL", "ABYSSAL", "HADAL", "VESSELS"],
    depthMeters: 10916,
    depthLabel: "10,916 M",
    pressureRating: "1,080.0 ATM",
    temperature: "2.4 °C",
    summary:
      "Swiss-designed, U.S. Navy-operated bathyscaphe that carried Jacques Piccard and Don Walsh to Challenger Deep on 23 January 1960—the first crewed arrival at Earth's deepest floor.",
    telemetryBars: [
      { label: "MAX OPERATING DEPTH", valueLabel: "10,916 M", pct: 99, tone: "amber" },
      { label: "SPHERE WALL THICK", valueLabel: "127 MM KRUPP STEEL", pct: 92, tone: "amber" },
      { label: "GASOLINE FLOAT", valueLabel: "85,000 L AVIATION", pct: 84, tone: "cyan" },
      { label: "BALLAST DROP", valueLabel: "9 TON IRON PELLETS", pct: 80, tone: "cyan" },
    ],
    specs: [
      { label: "LAUNCH / DIVE DATE", value: "23 JANUARY 1960 // PROJECT NEKTON" },
      { label: "CREW", value: "JACQUES PICCARD & LT. DON WALSH" },
      { label: "PRESSURE SPHERE", value: "2.16 M FORGED STEEL (13 TON)" },
      { label: "DESCENT / ASCENT", value: "4H 47M DOWN // 20 MIN ON BOTTOM" },
      { label: "INCIDENT NOTE", value: "OUTER PLEXIGLASS FRACTURE AT 9,000M" },
    ],
    fieldLog:
      "At 13:06 local time, Trieste settled into ivory diatomaceous ooze at 10,916m. Despite a violent shockwave from the cracking outer viewport at 9,000m, the inner acrylic cone held 1,080 ATM.",
  },
  {
    id: "deepsea-challenger",
    code: "DSV-2012 // DCV-1",
    scientificName: "Deepsea Challenger",
    commonName: "Deepsea Challenger",
    subtitle: "2012 Solo Dive",
    kind: "VESSEL",
    zoneTag: "VESSEL",
    filters: ["ALL", "ABYSSAL", "HADAL", "VESSELS"],
    depthMeters: 10908,
    depthLabel: "10,908 M",
    pressureRating: "1,079.2 ATM",
    temperature: "1.4 °C",
    summary:
      "Vertical-torpedo 7.3-meter deep-submergence vehicle engineered from proprietary ISOFLOAT syntactic foam, piloted solo by James Cameron on 26 March 2012 for 2h 36m of hadal floor survey.",
    telemetryBars: [
      { label: "MAX OPERATING DEPTH", valueLabel: "10,908 M", pct: 99, tone: "amber" },
      { label: "SYNTACTIC FOAM", valueLabel: "70% VEHICLE VOLUME", pct: 95, tone: "cyan" },
      { label: "SPHERE CONTRACTION", valueLabel: "2.5 MM AT 1,080 ATM", pct: 89, tone: "amber" },
      { label: "DESCENT VELOCITY", valueLabel: "150 M/MIN VERTICAL", pct: 92, tone: "cyan" },
    ],
    specs: [
      { label: "LAUNCH / DIVE DATE", value: "26 MARCH 2012 // CHALLENGER DEEP" },
      { label: "PILOT", value: "JAMES CAMERON (SOLO DESCENT)" },
      { label: "PRESSURE SPHERE", value: "1.09 M FORGED STEEL (64 MM WALL)" },
      { label: "BOTTOM DURATION", value: "2H 36M SURVEY & SAMPLING" },
      { label: "OPTICAL RIG", value: "2.4 M LED BOOM + 3D RED CAMERAS" },
    ],
    fieldLog:
      "Vertical profile sliced descent time to 2 hours 36 minutes. Under 1,079 ATM, the steel sphere compressed 2.5 mm inward while rotary syntactic beam held attitude steady above flat sediment plains.",
  },
];
