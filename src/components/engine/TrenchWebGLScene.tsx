"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type * as THREE from "three";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";
import { fbm2D, ridgedFbm2D } from "@/lib/terrainNoise";
import {
  buildBasaltChimneyGeometry,
  CHIMNEY_FRAGMENT_SHADER,
  CHIMNEY_VERTEX_SHADER,
  OCEAN_FRAGMENT_SHADER,
  OCEAN_VERTEX_SHADER,
  PLUME_FRAGMENT_SHADER,
  PLUME_VERTEX_SHADER,
  SIPHONOPHORE_NODES_FRAGMENT_SHADER,
  SIPHONOPHORE_NODES_VERTEX_SHADER,
  SIPHONOPHORE_RIBBON_FRAGMENT_SHADER,
  SIPHONOPHORE_RIBBON_VERTEX_SHADER,
  SIPHONOPHORE_TENTACLE_FRAGMENT_SHADER,
  SIPHONOPHORE_TENTACLE_VERTEX_SHADER,
} from "@/lib/centerpieceShaders";

const PARTICLE_COUNT = 2800;
const PLUME_PARTICLE_COUNT = 12500;

export function TrenchWebGLScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const { scrollProgressRef, scrollVelocityRef } = useSmoothScroll();

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let mounted = true;
    let rafId = 0;
    let cleanupThree: (() => void) | null = null;

    const initScene = async () => {
      const THREE = await import("three");
      if (!mounted || !containerRef.current) return;

      const width = window.innerWidth;
      const height = window.innerHeight;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 200);
      camera.position.set(0, 26, 36);

      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";
      containerRef.current.appendChild(renderer.domElement);

      // -----------------------------------------------------------------------
      // 1. PROCEDURAL 3D CANYON WALLS (Left & Right Flanks)
      // -----------------------------------------------------------------------
      const buildCanyonWall = (side: -1 | 1) => {
        const geom = new THREE.PlaneGeometry(118, 138, 88, 112);
        const posAttr = geom.attributes.position;
        const seedOffset = side === -1 ? 11.7 : 47.3;

        for (let i = 0; i < posAttr.count; i++) {
          const lx = posAttr.getX(i); // maps along world Z after rotation
          const ly = posAttr.getY(i); // maps along world Y

          // Displace along local +Z (which points inward toward trench center!)
          const ridged = ridgedFbm2D(lx * 0.055 + seedOffset, ly * 0.055 - 3.2, 5);
          const strata = fbm2D(lx * 0.14 - seedOffset, ly * 0.22 + 1.9, 4);
          const terrace = Math.sin(ly * 0.35 + strata * 2.2) * 1.1;

          // Stronger jagged relief further back and deeper in the trench
          const depthTaper = 0.75 + Math.max(0, -ly / 70) * 0.55;
          const displacement = (ridged * 10.5 + strata * 2.8 + terrace) * depthTaper;

          posAttr.setZ(i, displacement);
        }

        geom.computeVertexNormals();
        return geom;
      };

      const leftGeom = buildCanyonWall(-1);
      const rightGeom = buildCanyonWall(1);

      const canyonUniforms = {
        uTime: { value: 0 },
        uDepthProgress: { value: 0 },
        uMouseWorld: { value: new THREE.Vector3(0, 20, 0) },
        uSonarOrigin: { value: new THREE.Vector3(0, 0, 0) },
        uSonarTime: { value: 10 },
        uSonarActive: { value: 0 },
        uAccentColor: { value: new THREE.Color(0x00f0ff) },
      };

      const canyonMaterial = new THREE.ShaderMaterial({
        uniforms: canyonUniforms,
        transparent: true,
        depthWrite: true,
        vertexShader: `
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying vec2 vUv;

          void main() {
            vUv = uv;
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPosition.xyz;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uDepthProgress;
          uniform vec3 uMouseWorld;
          uniform vec3 uSonarOrigin;
          uniform float uSonarTime;
          uniform float uSonarActive;
          uniform vec3 uAccentColor;

          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying vec2 vUv;

          void main() {
            vec3 N = normalize(vWorldNormal);
            vec3 V = normalize(cameraPosition - vWorldPos);

            // Base abyssal rock palette (#010308 near total darkness below 1,000m)
            vec3 rockDark = vec3(0.004, 0.012, 0.032);
            vec3 surfaceTint = vec3(0.035, 0.19, 0.30);

            // Surface caustics fade rapidly below uDepthProgress = 0.25
            float surfaceFactor = 1.0 - smoothstep(0.02, 0.32, uDepthProgress);
            float causticA = sin(vWorldPos.z * 0.32 + uTime * 1.45 + vWorldPos.y * 0.22);
            float causticB = cos(vWorldPos.x * 0.48 - uTime * 1.15 + vWorldPos.y * 0.35);
            float caustics = pow(max(0.0, 0.5 + 0.5 * causticA * causticB), 2.4);

            // Subtle ambient elevation contours visible even in deep zones
            float contourBand = abs(fract(vWorldPos.y * 0.42) - 0.5);
            float ambientContour = smoothstep(0.045, 0.008, contourBand) * (0.14 + 0.12 * (1.0 - uDepthProgress));

            // Rim lighting for silhouette definition against Vanta Fog
            float fresnel = pow(1.0 - max(0.0, dot(N, V)), 3.2);
            vec3 baseColor = mix(rockDark, surfaceTint, surfaceFactor * 0.72);
            baseColor += vec3(0.18, 0.78, 0.95) * caustics * surfaceFactor * 0.55;
            baseColor += uAccentColor * ambientContour * 0.45;
            baseColor += uAccentColor * fresnel * (0.12 + surfaceFactor * 0.18);

            // Cursor 3D Floodlight Illumination
            float mouseDist = distance(vWorldPos, uMouseWorld);
            vec3 mouseDir = normalize(uMouseWorld - vWorldPos + vec3(0.0001));
            float mouseNdotL = max(0.0, dot(N, mouseDir));
            float floodCone = smoothstep(26.0, 1.5, mouseDist);
            float floodStrength = mix(0.22, 1.0, smoothstep(0.12, 0.42, uDepthProgress));
            vec3 floodLight = uAccentColor * floodCone * (0.35 + 0.85 * mouseNdotL) * floodStrength * 0.72;

            // Click-to-Sonar Pulse Wave
            float sonarDist = distance(vWorldPos, uSonarOrigin);
            float waveRadius = uSonarTime * 44.0;
            float ringDist = abs(sonarDist - waveRadius);

            // Razor-sharp glowing wave front
            float leadingRing = smoothstep(2.4, 0.0, ringDist);
            // Trailing illumination wake
            float behindMask = smoothstep(waveRadius + 0.5, waveRadius - 1.0, sonarDist) *
                               smoothstep(waveRadius - 22.0, waveRadius - 3.0, sonarDist);

            // Crisp topographic contour + structural wireframe mesh revealed by sonar wave
            float hiContour = smoothstep(0.055, 0.006, abs(fract(vWorldPos.y * 0.95) - 0.5));
            float wireU = smoothstep(0.045, 0.006, abs(fract(vUv.x * 52.0) - 0.5));
            float wireV = smoothstep(0.045, 0.006, abs(fract(vUv.y * 58.0) - 0.5));
            float wireGrid = max(wireU, wireV) * 0.65;

            // Specular rock highlight from sonar origin
            vec3 sonarDir = normalize(uSonarOrigin - vWorldPos + vec3(0.0001));
            vec3 halfVec = normalize(sonarDir + V);
            float spec = pow(max(0.0, dot(N, halfVec)), 18.0);

            float sonarDecay = (1.0 - smoothstep(0.15, 2.2, uSonarTime)) * uSonarActive;
            vec3 sonarColor = mix(vec3(0.0, 0.94, 1.0), uAccentColor, 0.45);
            vec3 sonarGlow =
              sonarColor * (leadingRing * 1.45 + behindMask * (hiContour * 1.15 + wireGrid * 0.8 + spec * 0.7)) *
              sonarDecay;

            // Distance fog blend along Z so far canyon walls melt cleanly into Vanta ocean
            float depthFog = smoothstep(52.0, -52.0, vWorldPos.z);
            vec3 finalColor = baseColor + floodLight + sonarGlow;

            float alpha = clamp((0.55 + fresnel * 0.35 + leadingRing * 0.45 * sonarDecay) * depthFog, 0.0, 0.94);
            gl_FragColor = vec4(finalColor, alpha);
          }
        `,
      });

      const leftWall = new THREE.Mesh(leftGeom, canyonMaterial);
      leftWall.rotation.y = Math.PI / 2;
      leftWall.position.set(-24.5, -2, -8);

      const rightWall = new THREE.Mesh(rightGeom, canyonMaterial);
      rightWall.rotation.y = -Math.PI / 2;
      rightWall.position.set(24.5, -2, -8);

      const canyonGroup = new THREE.Group();
      canyonGroup.add(leftWall, rightWall);
      scene.add(canyonGroup);

      // Invisible center plane for cursor floodlight & click-to-sonar raycast when clicking the central trench gap
      const fallbackPlaneGeom = new THREE.PlaneGeometry(160, 180);
      const fallbackPlaneMat = new THREE.MeshBasicMaterial({ visible: false });
      const fallbackPlane = new THREE.Mesh(fallbackPlaneGeom, fallbackPlaneMat);
      fallbackPlane.position.set(0, 0, -4);
      scene.add(fallbackPlane);

      // -----------------------------------------------------------------------
      // 2. 2,800 MARINE SNOW, MICRO-BUBBLE & BIOLUMINESCENT PARTICLES
      // -----------------------------------------------------------------------
      const positions = new Float32Array(PARTICLE_COUNT * 3);
      const sizes = new Float32Array(PARTICLE_COUNT);
      const kinds = new Float32Array(PARTICLE_COUNT);
      const phases = new Float32Array(PARTICLE_COUNT);

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        positions[i3] = (Math.random() - 0.5) * 90;
        positions[i3 + 1] = (Math.random() - 0.5) * 65;
        positions[i3 + 2] = (Math.random() - 0.5) * 52;

        const r = Math.random();
        const kind = r < 0.64 ? 0 : r < 0.86 ? 1 : 2;
        kinds[i] = kind;
        sizes[i] =
          kind === 0
            ? 1.4 + Math.random() * 2.8
            : kind === 1
              ? 1.0 + Math.random() * 2.0
              : 1.8 + Math.random() * 3.4;
        phases[i] = Math.random() * Math.PI * 2;
      }

      const particleGeometry = new THREE.BufferGeometry();
      particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      particleGeometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
      particleGeometry.setAttribute("aKind", new THREE.BufferAttribute(kinds, 1));
      particleGeometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

      const particleUniforms = {
        uTime: { value: 0 },
        uScrollOffset: { value: 0 },
        uVelocity: { value: 0 },
        uDepthProgress: { value: 0 },
        uCameraY: { value: 26 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      };

      const particleMaterial = new THREE.ShaderMaterial({
        uniforms: particleUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          attribute float aSize;
          attribute float aKind;
          attribute float aPhase;

          uniform float uTime;
          uniform float uScrollOffset;
          uniform float uVelocity;
          uniform float uDepthProgress;
          uniform float uCameraY;
          uniform float uPixelRatio;

          varying float vKind;
          varying float vAlpha;
          varying float vPhase;

          void main() {
            vKind = aKind;
            vPhase = aPhase;

            vec3 pos = position;
            float depthLayer = clamp((pos.z + 26.0) / 52.0, 0.2, 1.35);

            pos.x += sin(uTime * 0.45 + aPhase + pos.y * 0.14) * (0.45 + aKind * 0.35);

            float naturalSpeed = aKind == 1.0 ? 0.55 : -0.32;
            float scrollShift = uScrollOffset * (0.85 + depthLayer * 1.45);
            float yWrapped = mod(pos.y + uTime * naturalSpeed + scrollShift + 32.5, 65.0) - 32.5;
            pos.y = uCameraY + yWrapped;

            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            gl_Position = projectionMatrix * mvPosition;

            float velocityStretch = 1.0 + min(abs(uVelocity) * 0.018, 0.65);
            gl_PointSize = aSize * velocityStretch * uPixelRatio * (34.0 / max(8.0, -mvPosition.z));

            float zoneVisibility = 1.0;
            if (aKind == 1.0) {
              zoneVisibility = mix(1.0, 0.22, smoothstep(0.15, 0.75, uDepthProgress));
            } else if (aKind == 2.0) {
              zoneVisibility = mix(0.25, 1.0, smoothstep(0.2, 0.65, uDepthProgress));
            }

            float pulse = 0.55 + 0.45 * sin(uTime * (1.2 + aKind * 0.9) + aPhase * 3.0);
            vAlpha = zoneVisibility * pulse * smoothstep(-48.0, -14.0, mvPosition.z);
          }
        `,
        fragmentShader: `
          uniform float uDepthProgress;
          varying float vKind;
          varying float vAlpha;
          varying float vPhase;

          void main() {
            vec2 uv = gl_PointCoord - vec2(0.5);
            float dist = length(uv);
            if (dist > 0.5) discard;

            float soft = smoothstep(0.5, 0.04, dist);
            vec3 color;

            if (vKind < 0.5) {
              color = mix(vec3(0.75, 0.92, 0.98), vec3(0.38, 0.62, 0.78), uDepthProgress);
              soft *= 0.55;
            } else if (vKind < 1.5) {
              float ring = smoothstep(0.48, 0.30, dist) * smoothstep(0.12, 0.36, dist);
              color = vec3(0.55, 0.95, 1.0);
              soft = max(soft * 0.35, ring * 0.85);
            } else {
              vec3 bioCyan = vec3(0.0, 0.94, 1.0);
              vec3 iceWhite = vec3(0.75, 0.96, 1.0);
              float whiteChance = step(5.2, vPhase) * smoothstep(0.72, 0.96, uDepthProgress);
              color = mix(bioCyan, iceWhite, whiteChance);
              soft = pow(soft, 1.35) * 1.1;
            }

            gl_FragColor = vec4(color, soft * vAlpha);
          }
        `,
      });

      const points = new THREE.Points(particleGeometry, particleMaterial);
      scene.add(points);

      // -----------------------------------------------------------------------
      // 3. CENTERPIECE 1: STORMY GERSTNER OCEAN SURFACE (0m - 80m)
      // -----------------------------------------------------------------------
      const oceanGeom = new THREE.PlaneGeometry(190, 150, 140, 110);
      oceanGeom.rotateX(-Math.PI / 2);

      const oceanUniforms = {
        uTime: { value: 0 },
        uOpacity: { value: 1 },
        uMouseWorld: { value: new THREE.Vector3(0, 24.4, 0) },
      };

      const oceanMat = new THREE.ShaderMaterial({
        uniforms: oceanUniforms,
        vertexShader: OCEAN_VERTEX_SHADER,
        fragmentShader: OCEAN_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const oceanMesh = new THREE.Mesh(oceanGeom, oceanMat);
      oceanMesh.position.set(0, 24.4, -18);
      oceanMesh.frustumCulled = false;
      scene.add(oceanMesh);

      // -----------------------------------------------------------------------
      // 4. CENTERPIECE 2: BIOLUMINESCENT SIPHONOPHORE (1,800m - 3,600m)
      // -----------------------------------------------------------------------
      const siphonophoreGroup = new THREE.Group();
      siphonophoreGroup.visible = false;
      scene.add(siphonophoreGroup);

      const siphonSharedUniforms = {
        uTime: { value: 0 },
        uVisibility: { value: 0 },
        uMouseWorld: { value: new THREE.Vector3(0, -10, 0) },
        uSonarActive: { value: 0 },
        uSonarTime: { value: 10 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      };

      // A. Central Colony Ribbon
      const siphonRibbonGeom = new THREE.PlaneGeometry(34, 1.45, 180, 12);
      const siphonRibbonMat = new THREE.ShaderMaterial({
        uniforms: siphonSharedUniforms,
        vertexShader: SIPHONOPHORE_RIBBON_VERTEX_SHADER,
        fragmentShader: SIPHONOPHORE_RIBBON_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const siphonRibbon = new THREE.Mesh(siphonRibbonGeom, siphonRibbonMat);
      siphonRibbon.frustumCulled = false;
      siphonophoreGroup.add(siphonRibbon);

      // B. 28 Trailing Bioluminescent Tentacle Curtains (Single merged LineSegments)
      const filamentCount = 28;
      const filamentSegs = 22;
      const totalSegVerts = filamentCount * filamentSegs * 2;
      const tPos = new Float32Array(totalSegVerts * 3);
      const tSpineX = new Float32Array(totalSegVerts);
      const tDropT = new Float32Array(totalSegVerts);
      const tLength = new Float32Array(totalSegVerts);
      const tPhase = new Float32Array(totalSegVerts);

      let vPtr = 0;
      for (let f = 0; f < filamentCount; f++) {
        const fx = -14.8 + (f / (filamentCount - 1)) * 29.6;
        const len = 3.6 + Math.sin(f * 1.7) * 1.8 + 1.8;
        const phase = f * 0.72;
        for (let s = 0; s < filamentSegs; s++) {
          const d0 = s / filamentSegs;
          const d1 = (s + 1) / filamentSegs;

          tPos[vPtr * 3] = fx;
          tSpineX[vPtr] = fx;
          tDropT[vPtr] = d0;
          tLength[vPtr] = len;
          tPhase[vPtr] = phase;
          vPtr++;

          tPos[vPtr * 3] = fx;
          tSpineX[vPtr] = fx;
          tDropT[vPtr] = d1;
          tLength[vPtr] = len;
          tPhase[vPtr] = phase;
          vPtr++;
        }
      }

      const siphonTentacleGeom = new THREE.BufferGeometry();
      siphonTentacleGeom.setAttribute("position", new THREE.BufferAttribute(tPos, 3));
      siphonTentacleGeom.setAttribute("aSpineX", new THREE.BufferAttribute(tSpineX, 1));
      siphonTentacleGeom.setAttribute("aDropT", new THREE.BufferAttribute(tDropT, 1));
      siphonTentacleGeom.setAttribute("aLength", new THREE.BufferAttribute(tLength, 1));
      siphonTentacleGeom.setAttribute("aPhase", new THREE.BufferAttribute(tPhase, 1));

      const siphonTentacleMat = new THREE.ShaderMaterial({
        uniforms: siphonSharedUniforms,
        vertexShader: SIPHONOPHORE_TENTACLE_VERTEX_SHADER,
        fragmentShader: SIPHONOPHORE_TENTACLE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const siphonTentacles = new THREE.LineSegments(siphonTentacleGeom, siphonTentacleMat);
      siphonTentacles.frustumCulled = false;
      siphonophoreGroup.add(siphonTentacles);

      // C. 36 Pulsing Nectophore Nodes
      const nodeCount = 36;
      const nPos = new Float32Array(nodeCount * 3);
      const nSpineX = new Float32Array(nodeCount);
      const nPhase = new Float32Array(nodeCount);
      const nSize = new Float32Array(nodeCount);

      for (let i = 0; i < nodeCount; i++) {
        const sx = -15.2 + (i / (nodeCount - 1)) * 30.4;
        nPos[i * 3] = sx;
        nSpineX[i] = sx;
        nPhase[i] = i;
        nSize[i] = 3.2 + (1 - Math.abs(sx) / 17.0) * 3.8;
      }

      const siphonNodesGeom = new THREE.BufferGeometry();
      siphonNodesGeom.setAttribute("position", new THREE.BufferAttribute(nPos, 3));
      siphonNodesGeom.setAttribute("aSpineX", new THREE.BufferAttribute(nSpineX, 1));
      siphonNodesGeom.setAttribute("aPhase", new THREE.BufferAttribute(nPhase, 1));
      siphonNodesGeom.setAttribute("aSize", new THREE.BufferAttribute(nSize, 1));

      const siphonNodesMat = new THREE.ShaderMaterial({
        uniforms: siphonSharedUniforms,
        vertexShader: SIPHONOPHORE_NODES_VERTEX_SHADER,
        fragmentShader: SIPHONOPHORE_NODES_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const siphonNodes = new THREE.Points(siphonNodesGeom, siphonNodesMat);
      siphonNodes.frustumCulled = false;
      siphonophoreGroup.add(siphonNodes);

      // -----------------------------------------------------------------------
      // 5. CENTERPIECE 3: HYDROTHERMAL BLACK SMOKERS & CURL-NOISE PLUME (9,200m+)
      // -----------------------------------------------------------------------
      const ventGroup = new THREE.Group();
      ventGroup.visible = false;
      scene.add(ventGroup);

      const chimneySpecs = [
        { x: -12.6, y: -44.2, z: -2.0, topR: 0.72, botR: 2.3, h: 14.8, seed: 3.1 },
        { x: -8.3, y: -44.8, z: 4.8, topR: 0.56, botR: 1.85, h: 12.6, seed: 9.4 },
        { x: 8.6, y: -44.5, z: 3.8, topR: 0.62, botR: 1.95, h: 13.2, seed: 15.7 },
        { x: 13.0, y: -43.8, z: -3.0, topR: 0.78, botR: 2.45, h: 15.4, seed: 22.3 },
      ];

      const chimneyUniforms = {
        uTime: { value: 0 },
        uVisibility: { value: 0 },
        uMouseWorld: { value: new THREE.Vector3(0, -36, 0) },
      };

      const chimneyMat = new THREE.ShaderMaterial({
        uniforms: chimneyUniforms,
        vertexShader: CHIMNEY_VERTEX_SHADER,
        fragmentShader: CHIMNEY_FRAGMENT_SHADER,
        transparent: true,
      });

      const chimneyGeoms: THREE.BufferGeometry[] = [];
      const chimneyMouths: Array<[number, number, number]> = [];

      chimneySpecs.forEach((spec) => {
        const geom = buildBasaltChimneyGeometry(THREE, spec.topR, spec.botR, spec.h, spec.seed);
        chimneyGeoms.push(geom);
        const mesh = new THREE.Mesh(geom, chimneyMat);
        mesh.position.set(spec.x, spec.y, spec.z);
        ventGroup.add(mesh);
        chimneyMouths.push([spec.x, spec.y + spec.h * 0.5 - 0.3, spec.z]);
      });

      // 12,500 GPU Curl-Noise Thermal Plume & Mineral Ember Particles
      const plumeDummyPos = new Float32Array(PLUME_PARTICLE_COUNT * 3);
      const plumeOrigins = new Float32Array(PLUME_PARTICLE_COUNT * 3);
      const plumeSeeds = new Float32Array(PLUME_PARTICLE_COUNT * 3);
      const plumeKinds = new Float32Array(PLUME_PARTICLE_COUNT);

      for (let i = 0; i < PLUME_PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const mouth = chimneyMouths[i % chimneyMouths.length];
        plumeDummyPos[i3] = mouth[0];
        plumeDummyPos[i3 + 1] = mouth[1];
        plumeDummyPos[i3 + 2] = mouth[2];

        plumeOrigins[i3] = mouth[0];
        plumeOrigins[i3 + 1] = mouth[1];
        plumeOrigins[i3 + 2] = mouth[2];

        plumeSeeds[i3] = Math.random();
        plumeSeeds[i3 + 1] = Math.random();
        plumeSeeds[i3 + 2] = Math.random();
        plumeKinds[i] = Math.random() < 0.34 ? 1.0 : 0.0;
      }

      const plumeGeom = new THREE.BufferGeometry();
      plumeGeom.setAttribute("position", new THREE.BufferAttribute(plumeDummyPos, 3));
      plumeGeom.setAttribute("aOrigin", new THREE.BufferAttribute(plumeOrigins, 3));
      plumeGeom.setAttribute("aSeed", new THREE.BufferAttribute(plumeSeeds, 3));
      plumeGeom.setAttribute("aKind", new THREE.BufferAttribute(plumeKinds, 1));

      const plumeUniforms = {
        uTime: { value: 0 },
        uVisibility: { value: 0 },
        uMouseWorld: { value: new THREE.Vector3(0, -36, 0) },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      };

      const plumeMat = new THREE.ShaderMaterial({
        uniforms: plumeUniforms,
        vertexShader: PLUME_VERTEX_SHADER,
        fragmentShader: PLUME_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
      });

      const plumePoints = new THREE.Points(plumeGeom, plumeMat);
      plumePoints.frustumCulled = false;
      ventGroup.add(plumePoints);

      // -----------------------------------------------------------------------
      // 3. RAYCASTING (Cursor Floodlight & Click-to-Sonar)
      // -----------------------------------------------------------------------
      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2(0, 0);
      const targetMouseWorld = new THREE.Vector3(0, 20, -4);
      let mouseX = 0;
      let mouseY = 0;
      let targetCamX = 0;

      const cyanColor = new THREE.Color(0x00f0ff);

      const raycastAtClientPoint = (clientX: number, clientY: number) => {
        pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
        pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects([leftWall, rightWall, fallbackPlane], false);
        return hits.length > 0 ? hits[0].point : null;
      };

      const onPointerMove = (e: PointerEvent) => {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 2;

        if (pathnameRef.current === "/") {
          const pt = raycastAtClientPoint(e.clientX, e.clientY);
          if (pt) {
            targetMouseWorld.copy(pt);
          }
        }
      };

      const onPointerDown = (e: PointerEvent) => {
        if (pathnameRef.current !== "/") return;
        if (e.button !== 0) return;

        const target = e.target;
        if (
          target instanceof Element &&
          target.closest(
            'a, button, [role="button"], input, select, textarea, header, footer, aside, [data-cursor="interactive"]',
          )
        ) {
          return;
        }

        const hitPoint = raycastAtClientPoint(e.clientX, e.clientY);
        if (hitPoint) {
          canyonUniforms.uSonarOrigin.value.copy(hitPoint);
          canyonUniforms.uSonarTime.value = 0;
          canyonUniforms.uSonarActive.value = 1;
          siphonSharedUniforms.uSonarTime.value = 0;
          siphonSharedUniforms.uSonarActive.value = 1;

          window.dispatchEvent(
            new CustomEvent("hadal:sonar-ping", {
              detail: {
                x: Number(hitPoint.x.toFixed(2)),
                y: Number(hitPoint.y.toFixed(2)),
                z: Number(hitPoint.z.toFixed(2)),
              },
            }),
          );
        }
      };

      const onResize = () => {
        if (!renderer) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h);
        particleUniforms.uPixelRatio.value = dpr;
        siphonSharedUniforms.uPixelRatio.value = dpr;
        plumeUniforms.uPixelRatio.value = dpr;
      };

      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("resize", onResize);

      const resizeObserver = new ResizeObserver(() => onResize());
      resizeObserver.observe(containerRef.current);

      let prevTime = performance.now();
      let scrollAccum = 0;
      let smoothedProgress = 0;

      const animate = (now: number) => {
        if (!mounted) return;
        const dt = Math.min(0.05, (now - prevTime) / 1000);
        prevTime = now;

        const isDescent = pathnameRef.current === "/";
        canyonGroup.visible = isDescent;

        const vel = scrollVelocityRef.current;
        const progress = scrollProgressRef.current;
        smoothedProgress += (progress - smoothedProgress) * 0.08;

        scrollAccum += vel * dt * 0.14;

        // Descend camera vertically: starts ABOVE stormy ocean surface (26.8) -> plunges through 24.4 -> -34.0
        const camY = isDescent ? 26.8 - smoothedProgress * 60.8 : 0;
        targetCamX += (mouseX * 1.9 - targetCamX) * 0.05;
        const swayX = isDescent ? Math.sin(smoothedProgress * Math.PI * 2.4) * 1.2 : 0;
        const surfaceDamp = Math.min(1, smoothedProgress / 0.05);
        const swayY = -mouseY * (0.25 + 0.85 * surfaceDamp);

        // Look slightly upward at Snell's window underside between progress 0.032 -> 0.075
        const snellTilt =
          isDescent && smoothedProgress > 0.028 && smoothedProgress < 0.09
            ? Math.sin(((smoothedProgress - 0.028) / 0.062) * Math.PI) * 5.2
            : 0;
        const lookY = camY - 2.4 + snellTilt - surfaceDamp * 1.1;

        camera.position.set(targetCamX + swayX, camY + swayY, 36);
        camera.lookAt(swayX * 0.35, lookY, -18);
        camera.rotation.z +=
          (Math.sin(smoothedProgress * Math.PI * 3.0) * 0.025 +
            Math.max(-0.025, Math.min(0.025, vel * 0.0008)) -
            camera.rotation.z) *
          0.08;

        // Gradually narrow canyon walls inward as depth increases (0m -> 10,984m)
        const wallSpread = 24.5 - smoothedProgress * 13.0;
        leftWall.position.x = -wallSpread;
        rightWall.position.x = wallSpread;
        fallbackPlane.position.y = camY;

        // Update Canyon Shader Uniforms
        canyonUniforms.uTime.value += dt;
        canyonUniforms.uDepthProgress.value = smoothedProgress;
        canyonUniforms.uMouseWorld.value.lerp(targetMouseWorld, 0.14);
        canyonUniforms.uAccentColor.value.copy(cyanColor);

        if (canyonUniforms.uSonarActive.value > 0) {
          canyonUniforms.uSonarTime.value += dt;
          if (canyonUniforms.uSonarTime.value >= 2.25) {
            canyonUniforms.uSonarActive.value = 0;
          }
        }

        // Update Particle Uniforms
        particleUniforms.uTime.value += dt;
        particleUniforms.uScrollOffset.value = scrollAccum + progress * 48.0;
        particleUniforms.uVelocity.value += (vel - particleUniforms.uVelocity.value) * 0.12;
        particleUniforms.uDepthProgress.value = smoothedProgress;
        particleUniforms.uCameraY.value = camY;

        // Update Centerpiece 1: Stormy Ocean Surface (0m - 80m)
        const oceanOpacity = isDescent
          ? Math.max(0, Math.min(1, 1 - (smoothedProgress - 0.07) / 0.08))
          : 0;
        oceanMesh.visible = isDescent && oceanOpacity > 0.005;
        if (oceanMesh.visible) {
          oceanUniforms.uTime.value += dt;
          oceanUniforms.uOpacity.value = oceanOpacity;
          oceanUniforms.uMouseWorld.value.copy(canyonUniforms.uMouseWorld.value);
        }

        // Update Centerpiece 2: Bioluminescent Siphonophore (1,800m - 3,600m)
        const siphonFadeIn = Math.max(0, Math.min(1, (smoothedProgress - 0.48) / 0.05));
        const siphonFadeOut = 1 - Math.max(0, Math.min(1, (smoothedProgress - 0.67) / 0.05));
        const siphonVis = isDescent ? siphonFadeIn * siphonFadeOut : 0;
        siphonophoreGroup.visible = isDescent && siphonVis > 0.005;
        if (siphonophoreGroup.visible) {
          siphonSharedUniforms.uTime.value += dt;
          siphonSharedUniforms.uVisibility.value = siphonVis;
          siphonSharedUniforms.uMouseWorld.value.copy(canyonUniforms.uMouseWorld.value);
          if (siphonSharedUniforms.uSonarActive.value > 0) {
            siphonSharedUniforms.uSonarTime.value += dt;
            if (siphonSharedUniforms.uSonarTime.value >= 2.25) {
              siphonSharedUniforms.uSonarActive.value = 0;
            }
          }
          siphonophoreGroup.position.set((0.59 - smoothedProgress) * 32.0, camY - 0.8, -2.0);
        }

        // Update Centerpiece 3: Hydrothermal Black Smokers & Curl-Noise Plume (9,200m+)
        const ventVis = isDescent
          ? Math.max(0, Math.min(1, (smoothedProgress - 0.83) / 0.11))
          : 0;
        ventGroup.visible = isDescent && ventVis > 0.005;
        if (ventGroup.visible) {
          chimneyUniforms.uTime.value += dt;
          chimneyUniforms.uVisibility.value = ventVis;
          chimneyUniforms.uMouseWorld.value.copy(canyonUniforms.uMouseWorld.value);

          plumeUniforms.uTime.value += dt;
          plumeUniforms.uVisibility.value = ventVis;
          plumeUniforms.uMouseWorld.value.copy(canyonUniforms.uMouseWorld.value);
        }

        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(animate);
      };

      rafId = window.requestAnimationFrame(animate);

      cleanupThree = () => {
        window.cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("resize", onResize);

        leftGeom.dispose();
        rightGeom.dispose();
        canyonMaterial.dispose();
        fallbackPlaneGeom.dispose();
        fallbackPlaneMat.dispose();
        particleGeometry.dispose();
        particleMaterial.dispose();
        oceanGeom.dispose();
        oceanMat.dispose();
        siphonRibbonGeom.dispose();
        siphonRibbonMat.dispose();
        siphonTentacleGeom.dispose();
        siphonTentacleMat.dispose();
        siphonNodesGeom.dispose();
        siphonNodesMat.dispose();
        chimneyGeoms.forEach((g) => g.dispose());
        chimneyMat.dispose();
        plumeGeom.dispose();
        plumeMat.dispose();
        renderer.renderLists?.dispose();
        renderer.dispose();

        if (renderer.domElement.parentElement) {
          renderer.domElement.parentElement.removeChild(renderer.domElement);
        }
      };
    };

    initScene();

    return () => {
      mounted = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (cleanupThree) cleanupThree();
    };
  }, [scrollProgressRef, scrollVelocityRef]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-[1] pointer-events-none"
    />
  );
}
