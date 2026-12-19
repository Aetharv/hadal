import type * as THREE from "three";
import { fbm2D, ridgedFbm2D } from "./terrainNoise";

// ============================================================================
// 1. GERSTNER WAVE OCEAN SURFACE SHADERS (Centerpiece 1: 0m - 80m)
// ============================================================================

export const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vFoam;
  varying vec2 vUv;

  vec3 gerstnerWave(vec2 pos, vec2 dir, float steepness, float wavelength, inout vec3 tangent, inout vec3 binormal) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k);
    vec2 d = normalize(dir);
    float f = k * (dot(d, pos) - c * uTime);
    float a = steepness / k;

    tangent += vec3(
      -d.x * d.x * (steepness * sin(f)),
      d.x * (steepness * cos(f)),
      -d.x * d.y * (steepness * sin(f))
    );
    binormal += vec3(
      -d.x * d.y * (steepness * sin(f)),
      d.y * (steepness * cos(f)),
      -d.y * d.y * (steepness * sin(f))
    );

    return vec3(
      d.x * (a * cos(f)),
      a * sin(f),
      d.y * (a * cos(f))
    );
  }

  void main() {
    vUv = uv;
    vec3 gridPoint = position;
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 p = gridPoint;

    p += gerstnerWave(gridPoint.xz, vec2(1.0, 0.34), 0.24, 22.0, tangent, binormal);
    p += gerstnerWave(gridPoint.xz, vec2(-0.55, 0.83), 0.19, 13.5, tangent, binormal);
    p += gerstnerWave(gridPoint.xz, vec2(0.32, -0.94), 0.15, 7.8, tangent, binormal);
    p += gerstnerWave(gridPoint.xz, vec2(-0.88, -0.28), 0.11, 4.6, tangent, binormal);

    vec3 localNormal = normalize(cross(binormal, tangent));
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * localNormal);
    vFoam = smoothstep(0.45, 1.45, p.y) * smoothstep(0.25, 0.9, 1.0 - localNormal.y + p.y * 0.32);

    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uMouseWorld;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vFoam;
  varying vec2 vUv;

  void main() {
    if (uOpacity <= 0.005) discard;

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) {
      N = -N;
    }

    float edgeX = smoothstep(0.5, 0.34, abs(vUv.x - 0.5));
    float edgeZ = smoothstep(0.5, 0.30, abs(vUv.y - 0.5));
    float edgeFade = edgeX * edgeZ;

    vec3 col;
    float alpha;

    if (gl_FrontFacing) {
      // Stormy above-water ocean surface
      vec3 troughColor = vec3(0.012, 0.043, 0.102);
      vec3 swellTeal = vec3(0.035, 0.18, 0.28);
      vec3 skyCyan = vec3(0.486, 0.933, 1.0);

      float fresnel = pow(1.0 - max(0.0, dot(N, V)), 4.2);
      vec3 moonDir = normalize(vec3(-0.22, 0.38, -0.9));
      vec3 H = normalize(moonDir + V);
      float spec = pow(max(0.0, dot(N, H)), 92.0);

      float heightMix = smoothstep(-0.6, 1.1, vWorldPos.y - 24.4);
      col = mix(troughColor, swellTeal, heightMix * 0.72);
      col = mix(col, skyCyan * 0.75, fresnel * 0.78);
      col += vec3(0.75, 0.97, 1.0) * spec * 1.45;

      // Frothy white-cyan wave crests
      float foamNoise = 0.5 + 0.5 * sin(vWorldPos.x * 1.9 + uTime * 2.1) * cos(vWorldPos.z * 2.3 - uTime * 1.7);
      float crestFoam = vFoam * (0.65 + 0.35 * foamNoise);
      col = mix(col, vec3(0.78, 0.96, 1.0), clamp(crestFoam * 0.85, 0.0, 1.0));

      alpha = clamp((0.86 + fresnel * 0.12 + crestFoam * 0.12) * edgeFade, 0.0, 0.96) * uOpacity;
    } else {
      // Underwater Snell's window & caustic shimmer looking upward
      float upAlign = abs(V.y);
      float snellCone = smoothstep(0.28, 0.68, upAlign);
      float c1 = sin(vWorldPos.x * 0.55 + uTime * 1.9 + sin(vWorldPos.z * 0.38 - uTime));
      float c2 = cos(vWorldPos.z * 0.62 - uTime * 1.6 + cos(vWorldPos.x * 0.42 + uTime));
      float caustic = pow(max(0.0, 0.5 + 0.5 * c1 * c2), 3.0);

      vec3 deepAbyss = vec3(0.015, 0.055, 0.14);
      vec3 windowCyan = vec3(0.38, 0.88, 1.0);
      col = mix(deepAbyss, windowCyan, snellCone * 0.78);
      col += vec3(0.75, 0.98, 1.0) * caustic * (0.35 + snellCone * 0.85);

      float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.8);
      col += vec3(0.0, 0.94, 1.0) * fresnel * 0.28;

      alpha = clamp((0.46 + snellCone * 0.44) * edgeFade, 0.0, 0.92) * uOpacity;
    }

    gl_FragColor = vec4(col, alpha);
  }
`;

// ============================================================================
// 2. BIOLUMINESCENT SIPHONOPHORE SHADERS (Centerpiece 2: 1,800m - 3,600m)
// ============================================================================

const SIPHONOPHORE_SPINE_GLSL = /* glsl */ `
  vec2 sampleSpine(float x, float t) {
    float sy = sin(x * 0.22 - t * 1.05) * 2.1 + cos(x * 0.44 + t * 0.65) * 0.75;
    float sz = cos(x * 0.19 - t * 0.92) * 2.4 + sin(x * 0.48 + t * 0.98) * 0.70;
    return vec2(sy, sz);
  }
`;

export const SIPHONOPHORE_RIBBON_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec2 vUv;
  varying float vSpineX;

  ${SIPHONOPHORE_SPINE_GLSL}

  void main() {
    vUv = uv;
    vSpineX = position.x;

    vec2 sp = sampleSpine(position.x, uTime);
    vec2 spNext = sampleSpine(position.x + 0.1, uTime);
    vec2 d = (spNext - sp) / 0.1;

    float twist = sin(position.x * 0.28 - uTime * 1.2) * 0.45;
    float halfW = position.y * (1.0 - 0.55 * pow(abs(position.x) / 17.0, 2.0));

    vec3 displaced = vec3(
      position.x,
      sp.x + halfW * cos(twist),
      sp.y + halfW * sin(twist)
    );

    vec3 tanX = normalize(vec3(1.0, d.x, d.y));
    vec3 tanY = normalize(vec3(0.0, cos(twist), sin(twist)));
    vec3 localN = normalize(cross(tanX, tanY));

    vec4 wp = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * localN);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const SIPHONOPHORE_RIBBON_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uVisibility;
  uniform vec3 uMouseWorld;
  uniform float uSonarActive;
  uniform float uSonarTime;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec2 vUv;
  varying float vSpineX;

  void main() {
    if (uVisibility <= 0.005) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndv = abs(dot(N, V));
    float fresnel = pow(1.0 - ndv, 2.5);

    // Edge rim + internal glass core
    float edgeMask = smoothstep(0.0, 0.26, abs(vUv.y - 0.5) * 2.0);
    float tipFade = smoothstep(17.0, 13.5, abs(vSpineX));

    // Iridescent shift: Cyan (#00F0FF) -> Violet (#8B5CF6) -> Magenta (#EC4899)
    vec3 cyan = vec3(0.0, 0.941, 1.0);
    vec3 violet = vec3(0.545, 0.361, 0.965);
    vec3 magenta = vec3(0.925, 0.282, 0.600);

    float iridPhase = fract(ndv * 0.85 + vSpineX * 0.045 - uTime * 0.14);
    vec3 irid = mix(cyan, violet, smoothstep(0.0, 0.5, iridPhase));
    irid = mix(irid, magenta, smoothstep(0.5, 1.0, iridPhase));
    irid = mix(irid, cyan, fresnel * 0.55);

    // Cursor light ripple cascading down the filaments
    float cursorDist = distance(vWorldPos, uMouseWorld);
    float cursorRipple = smoothstep(16.0, 0.5, cursorDist) *
      (0.55 + 0.45 * sin(cursorDist * 1.4 - uTime * 6.5));

    // Sonar nervous-system flare
    float sonarWaveFront = -18.0 + uSonarTime * 28.0;
    float sonarPulse = exp(-pow((vSpineX - sonarWaveFront) / 3.6, 2.0));
    float sonarDecay = (1.0 - smoothstep(0.2, 2.25, uSonarTime)) * uSonarActive;
    float sonarFlare = (sonarPulse * 1.6 + 0.45) * sonarDecay;

    vec3 color = irid * (0.38 + fresnel * 1.45 + edgeMask * 0.65);
    color += mix(cyan, violet, 0.35) * cursorRipple * 1.25;
    color += cyan * sonarFlare * 1.75;

    float alpha = (0.14 + fresnel * 0.68 + edgeMask * 0.25 + cursorRipple * 0.42 + sonarFlare * 0.55) *
      tipFade * uVisibility;

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.95));
  }
`;

export const SIPHONOPHORE_TENTACLE_VERTEX_SHADER = /* glsl */ `
  attribute float aSpineX;
  attribute float aDropT;
  attribute float aLength;
  attribute float aPhase;

  uniform float uTime;

  varying vec3 vWorldPos;
  varying float vDropT;
  varying float vSpineX;
  varying float vPhase;

  ${SIPHONOPHORE_SPINE_GLSL}

  void main() {
    vDropT = aDropT;
    vSpineX = aSpineX;
    vPhase = aPhase;

    vec2 sp = sampleSpine(aSpineX, uTime);
    float sway = aDropT * aDropT;
    float dx = sin(uTime * 1.55 - aDropT * 4.2 + aPhase) * 1.15 * sway;
    float dz = cos(uTime * 1.25 - aDropT * 3.6 + aPhase * 1.3) * 1.25 * sway;

    vec3 pos = vec3(
      aSpineX + dx,
      sp.x - aDropT * aLength,
      sp.y + dz
    );

    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const SIPHONOPHORE_TENTACLE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uVisibility;
  uniform vec3 uMouseWorld;
  uniform float uSonarActive;
  uniform float uSonarTime;

  varying vec3 vWorldPos;
  varying float vDropT;
  varying float vSpineX;
  varying float vPhase;

  void main() {
    if (uVisibility <= 0.005) discard;

    vec3 cyan = vec3(0.0, 0.941, 1.0);
    vec3 violet = vec3(0.545, 0.361, 0.965);
    vec3 magenta = vec3(0.925, 0.282, 0.600);

    float colorMix = clamp(vDropT * 1.1 + 0.15 * sin(vPhase + uTime), 0.0, 1.0);
    vec3 baseCol = mix(cyan, violet, smoothstep(0.0, 0.55, colorMix));
    baseCol = mix(baseCol, magenta, smoothstep(0.55, 1.0, colorMix));

    float cursorDist = distance(vWorldPos, uMouseWorld);
    float cursorRipple = smoothstep(14.0, 0.5, cursorDist) *
      (0.6 + 0.4 * sin(vDropT * 8.0 - uTime * 7.0));

    float sonarWaveFront = -18.0 + uSonarTime * 28.0;
    float sonarPulse = exp(-pow((vSpineX - sonarWaveFront) / 3.8, 2.0));
    float sonarDecay = (1.0 - smoothstep(0.2, 2.25, uSonarTime)) * uSonarActive;
    float sonarFlare = (sonarPulse * 1.5 + 0.4) * sonarDecay;

    float fade = (1.0 - vDropT * 0.82) * (0.65 + 0.35 * sin(uTime * 2.2 - vDropT * 5.0 + vPhase));
    vec3 col = baseCol * (0.75 + cursorRipple * 1.2) + cyan * sonarFlare * 1.4;
    float alpha = (fade * 0.52 + cursorRipple * 0.38 + sonarFlare * 0.5) * uVisibility;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.9));
  }
`;

export const SIPHONOPHORE_NODES_VERTEX_SHADER = /* glsl */ `
  attribute float aSpineX;
  attribute float aPhase;
  attribute float aSize;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vWorldPos;
  varying float vSpineX;
  varying float vPulse;

  ${SIPHONOPHORE_SPINE_GLSL}

  void main() {
    vSpineX = aSpineX;
    vec2 sp = sampleSpine(aSpineX, uTime);
    vec3 pos = vec3(aSpineX, sp.x, sp.y);
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;

    vPulse = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(aSpineX * 0.45 - uTime * 3.1 + aPhase * 0.2), 2.5);
    vec4 mv = viewMatrix * wp;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * (0.85 + vPulse * 0.45) * uPixelRatio * (42.0 / max(10.0, -mv.z));
  }
`;

export const SIPHONOPHORE_NODES_FRAGMENT_SHADER = /* glsl */ `
  uniform float uVisibility;
  uniform vec3 uMouseWorld;
  uniform float uSonarActive;
  uniform float uSonarTime;

  varying vec3 vWorldPos;
  varying float vSpineX;
  varying float vPulse;

  void main() {
    if (uVisibility <= 0.005) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = smoothstep(0.5, 0.02, d);
    float rim = smoothstep(0.46, 0.28, d) * smoothstep(0.14, 0.32, d);

    float cursorDist = distance(vWorldPos, uMouseWorld);
    float cursorGlow = smoothstep(14.0, 0.5, cursorDist);

    float sonarWaveFront = -18.0 + uSonarTime * 28.0;
    float sonarPulse = exp(-pow((vSpineX - sonarWaveFront) / 3.8, 2.0));
    float sonarDecay = (1.0 - smoothstep(0.2, 2.25, uSonarTime)) * uSonarActive;
    float sonarFlare = (sonarPulse * 1.6 + 0.35) * sonarDecay;

    vec3 col = mix(vec3(0.545, 0.361, 0.965), vec3(0.0, 0.941, 1.0), core + cursorGlow * 0.5);
    col += vec3(0.7, 0.98, 1.0) * sonarFlare;

    float alpha = (core * 0.55 + rim * 0.65) * (0.55 + vPulse * 0.6 + cursorGlow * 0.6 + sonarFlare) * uVisibility;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;

// ============================================================================
// 3. HYDROTHERMAL BLACK SMOKERS & CURL-NOISE PLUME (Centerpiece 3: 9,200m+)
// ============================================================================

export const CHIMNEY_VERTEX_SHADER = /* glsl */ `
  attribute float aVentProx;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vVentProx;

  void main() {
    vVentProx = aVentProx;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const CHIMNEY_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uVisibility;
  uniform vec3 uMouseWorld;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vVentProx;

  void main() {
    if (uVisibility <= 0.005) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.8);

    // Obsidian basalt rock base with understated moody cyan/white mineral veins
    vec3 basalt = vec3(0.018, 0.022, 0.035);
    vec3 ventCyan = vec3(0.0, 0.88, 1.0);
    vec3 ventWhite = vec3(0.78, 0.96, 1.0);

    float crackPatternA = abs(sin(vWorldPos.y * 1.65 + sin(vWorldPos.x * 2.4 + vWorldPos.z * 2.1) * 1.8));
    float crackPatternB = abs(cos(vWorldPos.x * 2.8 - vWorldPos.z * 2.3 + vWorldPos.y * 0.9));
    float vein = smoothstep(0.14, 0.015, min(crackPatternA, crackPatternB));
    float pulse = 0.65 + 0.35 * sin(uTime * 2.1 + vWorldPos.y * 0.9);

    float heatGlow = clamp(vein * (0.28 + vVentProx * 0.72) + pow(vVentProx, 2.8) * 0.75, 0.0, 1.0) * pulse;
    vec3 mineralCol = mix(ventCyan, ventWhite, smoothstep(0.45, 0.98, heatGlow));

    float cursorDist = distance(vWorldPos, uMouseWorld);
    float cursorHeat = smoothstep(14.0, 1.0, cursorDist) * 0.35;

    vec3 finalCol = basalt + mineralCol * (heatGlow * 0.85 + cursorHeat) + ventCyan * fresnel * (0.22 + vVentProx * 0.35);
    gl_FragColor = vec4(finalCol, uVisibility);
  }
`;

export const PLUME_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aOrigin;
  attribute vec3 aSeed;
  attribute float aKind;

  uniform float uTime;
  uniform float uVisibility;
  uniform vec3 uMouseWorld;
  uniform float uPixelRatio;

  varying float vKind;
  varying float vLife;
  varying float vHeat;

  // Compact 3D gradient/simplex-style noise + finite-difference curl
  vec3 hash33(vec3 p) {
    p = vec3(
      dot(p, vec3(127.1, 311.7, 74.7)),
      dot(p, vec3(269.5, 183.3, 246.1)),
      dot(p, vec3(113.5, 271.9, 124.6))
    );
    return fract(sin(p) * 43758.5453123) * 2.0 - 1.0;
  }

  float noise3D(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);

    return mix(
      mix(
        mix(dot(hash33(i + vec3(0,0,0)), f - vec3(0,0,0)),
            dot(hash33(i + vec3(1,0,0)), f - vec3(1,0,0)), u.x),
        mix(dot(hash33(i + vec3(0,1,0)), f - vec3(0,1,0)),
            dot(hash33(i + vec3(1,1,0)), f - vec3(1,1,0)), u.x),
        u.y
      ),
      mix(
        mix(dot(hash33(i + vec3(0,0,1)), f - vec3(0,0,1)),
            dot(hash33(i + vec3(1,0,1)), f - vec3(1,0,1)), u.x),
        mix(dot(hash33(i + vec3(0,1,1)), f - vec3(0,1,1)),
            dot(hash33(i + vec3(1,1,1)), f - vec3(1,1,1)), u.x),
        u.y
      ),
      u.z
    );
  }

  vec3 curlNoise(vec3 p) {
    float e = 0.12;
    float n1 = noise3D(p + vec3(0.0, e, 0.0));
    float n2 = noise3D(p - vec3(0.0, e, 0.0));
    float n3 = noise3D(p + vec3(0.0, 0.0, e));
    float n4 = noise3D(p - vec3(0.0, 0.0, e));
    float n5 = noise3D(p + vec3(e, 0.0, 0.0));
    float n6 = noise3D(p - vec3(e, 0.0, 0.0));

    float x = (n1 - n2) - (n3 - n4);
    float y = (n3 - n4) - (n5 - n6);
    float z = (n5 - n6) - (n1 - n2);
    return normalize(vec3(x, y, z) + vec3(0.0001));
  }

  void main() {
    vKind = aKind;

    float speed = aKind > 0.5 ? (0.28 + aSeed.y * 0.18) : (0.16 + aSeed.y * 0.12);
    float life = fract(aSeed.x + uTime * speed);
    vLife = life;

    float rise = life * (aKind > 0.5 ? 24.0 : 28.0);
    float spread = 0.45 + pow(life, 0.85) * (aKind > 0.5 ? 3.8 : 6.2);

    vec3 basePos = aOrigin + vec3(
      cos(aSeed.z * 6.283) * spread * 0.45,
      rise,
      sin(aSeed.z * 6.283) * spread * 0.45
    );

    // 3D Curl-Noise convective turbulence
    vec3 curl = curlNoise(basePos * 0.16 + vec3(0.0, -uTime * 0.45, 0.0));
    basePos += curl * spread * 0.65;

    // Interactive cursor vortex deflection
    vec3 toMouse = basePos - uMouseWorld;
    float mDist = length(toMouse);
    float vortexMask = smoothstep(15.0, 0.5, mDist);
    vec3 swirlDir = normalize(vec3(-toMouse.y, toMouse.x * 0.35, toMouse.z * 0.4) + vec3(0.001));
    basePos += (normalize(toMouse + vec3(0.001)) * 2.2 + swirlDir * 4.2) * vortexMask * (0.3 + life);

    vHeat = clamp(1.0 - life * 1.15 + vortexMask * 0.25, 0.0, 1.0);

    vec4 mv = modelViewMatrix * vec4(basePos, 1.0);
    gl_Position = projectionMatrix * mv;

    float baseSize = aKind > 0.5 ? (1.8 + aSeed.y * 2.4) : (6.0 + life * 15.0 + aSeed.y * 5.0);
    gl_PointSize = baseSize * uPixelRatio * (40.0 / max(10.0, -mv.z)) * step(0.005, uVisibility);
  }
`;

export const PLUME_FRAGMENT_SHADER = /* glsl */ `
  uniform float uVisibility;

  varying float vKind;
  varying float vLife;
  varying float vHeat;

  void main() {
    if (uVisibility <= 0.005) discard;

    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float birthFade = smoothstep(0.0, 0.08, vLife);
    float deathFade = 1.0 - smoothstep(0.55, 1.0, vLife);
    float lifeAlpha = birthFade * deathFade;

    if (vKind > 0.5) {
      // Subtle abyssal cyan/ice-white mineral sparks
      float spark = pow(smoothstep(0.5, 0.0, d), 1.8);
      vec3 sparkHot = vec3(0.88, 0.99, 1.0);
      vec3 sparkCyan = vec3(0.0, 0.88, 1.0);
      vec3 sparkCool = vec3(0.06, 0.18, 0.34);
      vec3 col = mix(sparkCool, sparkCyan, smoothstep(0.0, 0.55, vHeat));
      col = mix(col, sparkHot, smoothstep(0.55, 1.0, vHeat));
      gl_FragColor = vec4(col * 0.95, spark * lifeAlpha * 0.78 * uVisibility);
    } else {
      // Moody dark abyssal smoke lit subtly from below by cyan vent shimmer
      float softSmoke = smoothstep(0.5, 0.06, d);
      vec3 darkSmoke = vec3(0.018, 0.025, 0.042);
      vec3 litSmoke = vec3(0.04, 0.19, 0.28);
      vec3 col = mix(darkSmoke, litSmoke, pow(vHeat, 1.8) * 0.55);
      gl_FragColor = vec4(col, softSmoke * lifeAlpha * 0.32 * uVisibility);
    }
  }
`;

export function buildBasaltChimneyGeometry(
  THREE: typeof import("three"),
  topRadius: number,
  bottomRadius: number,
  height: number,
  seed: number,
): THREE.BufferGeometry {
  const geom = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 28, 36, false);
  const posAttr = geom.attributes.position;
  const ventProx = new Float32Array(posAttr.count);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);

    const normY = (y + height * 0.5) / height; // 0 = base, 1 = vent mouth
    const angle = Math.atan2(z, x);
    const radial = Math.hypot(x, z);

    if (radial > 0.05) {
      const n1 = ridgedFbm2D(angle * 1.4 + seed, normY * 3.8 - seed, 4);
      const n2 = fbm2D(angle * 3.2 - seed, normY * 7.2 + seed, 3);
      const terrace = Math.sin(normY * 22.0 + n2 * 2.5) * 0.16;
      const scale = 1.0 + n1 * 0.42 + n2 * 0.18 + terrace;
      posAttr.setX(i, x * scale);
      posAttr.setZ(i, z * scale);
    }
    ventProx[i] = Math.max(0, Math.min(1, normY));
  }

  geom.setAttribute("aVentProx", new THREE.BufferAttribute(ventProx, 1));
  geom.computeVertexNormals();
  return geom;
}
