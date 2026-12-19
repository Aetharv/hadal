"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import type * as THREE from "three";
import { SONAR_LANDMARKS, type SonarLandmark } from "@/lib/sonarLandmarks";
import { sampleTrenchElevation } from "@/lib/terrainNoise";

export type AtlasViewMode = "CONTOUR" | "WIREFRAME" | "THERMAL";

interface BathymetricAtlasCanvasProps {
  viewMode: AtlasViewMode;
  selectedLandmarkId: string | null;
  sweepTriggerCount: number;
  resetTriggerCount: number;
  onSelectLandmark: (landmark: SonarLandmark) => void;
}

const DEFAULT_CAM_POS: [number, number, number] = [0, 30, 44];
const DEFAULT_TARGET: [number, number, number] = [0, -4, 1];

export function BathymetricAtlasCanvas({
  viewMode,
  selectedLandmarkId,
  sweepTriggerCount,
  resetTriggerCount,
  onSelectLandmark,
}: BathymetricAtlasCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pinOverlayRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const viewModeRef = useRef<AtlasViewMode>(viewMode);
  const selectedIdRef = useRef<string | null>(selectedLandmarkId);
  const manualSweepActionRef = useRef<(() => void) | null>(null);
  const focusLandmarkActionRef = useRef<((landmark: SonarLandmark | null) => void) | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  useEffect(() => {
    viewModeRef.current = viewMode;
    if (materialRef.current) {
      materialRef.current.uniforms.uMode.value =
        viewMode === "CONTOUR" ? 0 : viewMode === "WIREFRAME" ? 1 : 2;
      materialRef.current.wireframe = viewMode === "WIREFRAME";
      materialRef.current.needsUpdate = true;
    }
  }, [viewMode]);

  useEffect(() => {
    selectedIdRef.current = selectedLandmarkId;
    const landmark = SONAR_LANDMARKS.find((l) => l.id === selectedLandmarkId) ?? null;
    if (landmark && focusLandmarkActionRef.current) {
      focusLandmarkActionRef.current(landmark);
    }
  }, [selectedLandmarkId]);

  useEffect(() => {
    if (sweepTriggerCount > 0) {
      manualSweepActionRef.current?.();
    }
  }, [sweepTriggerCount]);

  useEffect(() => {
    if (resetTriggerCount > 0) {
      focusLandmarkActionRef.current?.(null);
    }
  }, [resetTriggerCount]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let mounted = true;
    let rafId = 0;
    let activeCamTween: gsap.core.Tween | null = null;
    let cleanupThree: (() => void) | null = null;

    const initAtlas = async () => {
      const [THREEModule, controlsModule] = await Promise.all([
        import("three"),
        import("three/examples/jsm/controls/OrbitControls.js"),
      ]);

      if (!mounted || !containerRef.current) return;

      const THREE = THREEModule;
      const { OrbitControls } = controlsModule;

      const width = containerRef.current.clientWidth || window.innerWidth;
      const height = containerRef.current.clientHeight || window.innerHeight;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 260);
      camera.position.set(...DEFAULT_CAM_POS);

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

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 12;
      controls.maxDistance = 72;
      controls.maxPolarAngle = Math.PI * 0.47;
      controls.minPolarAngle = 0.22;
      controls.target.set(...DEFAULT_TARGET);
      controls.update();

      // -----------------------------------------------------------------------
      // 1. 160x160 BATHYMETRIC HEIGHTMAP MESH
      // -----------------------------------------------------------------------
      const terrainGeom = new THREE.PlaneGeometry(56, 56, 160, 160);
      terrainGeom.rotateX(-Math.PI / 2);

      const posAttr = terrainGeom.attributes.position;
      const thermalAttr = new Float32Array(posAttr.count);

      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const nx = vx / 28;
        const nz = vz / 28;
        const sample = sampleTrenchElevation(nx, nz);
        posAttr.setY(i, sample.y);
        thermalAttr[i] = sample.thermalIntensity;
      }

      terrainGeom.setAttribute("aThermal", new THREE.BufferAttribute(thermalAttr, 1));
      terrainGeom.computeVertexNormals();

      const uniforms = {
        uTime: { value: 0 },
        uMode: {
          value:
            viewModeRef.current === "CONTOUR"
              ? 0
              : viewModeRef.current === "WIREFRAME"
                ? 1
                : 2,
        },
        uManualWaveTime: { value: 10 },
        uManualWaveActive: { value: 0 },
        uManualOrigin: { value: new THREE.Vector3(0, -6, 0) },
      };

      const terrainMat = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        wireframe: viewModeRef.current === "WIREFRAME",
        vertexShader: `
          attribute float aThermal;
          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying float vThermal;
          varying vec2 vUv;

          void main() {
            vUv = uv;
            vThermal = aThermal;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uMode;
          uniform float uManualWaveTime;
          uniform float uManualWaveActive;
          uniform vec3 uManualOrigin;

          varying vec3 vWorldPos;
          varying vec3 vWorldNormal;
          varying float vThermal;
          varying vec2 vUv;

          void main() {
            vec3 N = normalize(vWorldNormal);
            vec3 V = normalize(cameraPosition - vWorldPos);
            float hNorm = clamp((vWorldPos.y + 13.5) / 22.0, 0.0, 1.0);

            // Elevation contour lines
            float majorContour = smoothstep(0.05, 0.006, abs(fract(vWorldPos.y * 0.65) - 0.5));
            float minorContour = smoothstep(0.035, 0.005, abs(fract(vWorldPos.y * 1.95) - 0.5));

            // Base lighting
            vec3 lightDir = normalize(vec3(0.4, 0.85, 0.35));
            float diff = max(0.18, dot(N, lightDir));
            float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.5);

            // Automated continuous radial radar sweep
            float angle = atan(vWorldPos.z, vWorldPos.x);
            float sweepAngle = mod(uTime * 0.72, 6.2831853) - 3.14159265;
            float angleDelta = mod(sweepAngle - angle + 6.2831853, 6.2831853);
            float radarTrail = smoothstep(0.85, 0.0, angleDelta) * step(angleDelta, 0.85);
            float radarEdge = smoothstep(0.045, 0.0, angleDelta);

            // Manual full-map sonar sweep wave
            float waveDist = distance(vWorldPos, uManualOrigin);
            float waveRadius = uManualWaveTime * 34.0;
            float manualRing = smoothstep(2.2, 0.0, abs(waveDist - waveRadius));
            float manualDecay = (1.0 - smoothstep(0.2, 2.2, uManualWaveTime)) * uManualWaveActive;
            float manualWake = smoothstep(waveRadius + 0.4, waveRadius - 1.2, waveDist) *
                               smoothstep(waveRadius - 14.0, waveRadius - 2.0, waveDist) *
                               manualDecay;

            // Hydrothermal fissure pulse at deepest trench floor & vents
            float thermalPulse = 0.55 + 0.45 * sin(uTime * 2.4 + vWorldPos.x * 0.45 + vWorldPos.z * 0.35);
            vec3 hydrothermalColor = vec3(1.0, 0.33, 0.0) * vThermal * thermalPulse;

            vec3 color;

            if (uMode < 0.5) {
              // CONTOUR MODE: deep indigo slopes + glowing cyan ridges + hydrothermal floor fissures
              vec3 abyssFloor = vec3(0.015, 0.03, 0.09);
              vec3 indigoSlope = vec3(0.04, 0.11, 0.28);
              vec3 cyanRidge = vec3(0.0, 0.85, 1.0);
              color = mix(abyssFloor, indigoSlope, smoothstep(0.08, 0.65, hNorm));
              color *= diff * 1.15;
              color += mix(indigoSlope, cyanRidge, smoothstep(0.35, 0.92, hNorm)) * majorContour * 0.85;
              color += cyanRidge * minorContour * 0.22;
              color += hydrothermalColor * 0.95;
            } else if (uMode < 1.5) {
              // WIREFRAME MODE: crisp technical cyan/amber mesh
              vec3 wireCyan = vec3(0.0, 0.94, 1.0);
              vec3 wireIndigo = vec3(0.18, 0.42, 0.95);
              color = mix(wireIndigo, wireCyan, hNorm) * (0.55 + 0.55 * diff);
              color += hydrothermalColor * 1.15;
            } else {
              // THERMAL MODE: abyssal blue -> cyan -> amber -> volcanic orange-gold
              vec3 cold = vec3(0.02, 0.06, 0.22);
              vec3 warm = vec3(0.0, 0.78, 0.95);
              vec3 hot = vec3(1.0, 0.33, 0.0);
              vec3 peak = vec3(1.0, 0.74, 0.18);
              float heat = clamp(vThermal * 1.15 + (1.0 - hNorm) * 0.35, 0.0, 1.0);
              color = mix(cold, warm, smoothstep(0.05, 0.42, heat));
              color = mix(color, hot, smoothstep(0.42, 0.75, heat));
              color = mix(color, peak, smoothstep(0.75, 1.0, heat) * thermalPulse);
              color *= 0.65 + 0.5 * diff;
              color += vec3(1.0, 0.45, 0.1) * majorContour * 0.35;
            }

            // Apply radar sweep + manual sonar wave + edge vignette fade
            color += vec3(0.0, 0.94, 1.0) * (radarTrail * 0.32 + radarEdge * 0.95);
            color += vec3(0.0, 0.96, 1.0) * (manualRing * 1.35 * manualDecay + manualWake * (0.45 + majorContour * 0.9));
            color += vec3(0.0, 0.9, 1.0) * fresnel * 0.18;

            float edgeDist = max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)) * 2.0;
            float edgeAlpha = smoothstep(1.0, 0.82, edgeDist);

            gl_FragColor = vec4(color, edgeAlpha * (uMode > 0.5 && uMode < 1.5 ? 0.85 : 0.95));
          }
        `,
      });

      materialRef.current = terrainMat;
      const terrainMesh = new THREE.Mesh(terrainGeom, terrainMat);
      scene.add(terrainMesh);

      // -----------------------------------------------------------------------
      // 2. 5 LANDMARK 3D LASER-DROP BEACONS
      // -----------------------------------------------------------------------
      const disposables: Array<{ dispose: () => void }> = [];
      const beaconHeadPositions = new Map<string, THREE.Vector3>();
      const beaconRings = new Map<string, THREE.Mesh>();

      SONAR_LANDMARKS.forEach((lm) => {
        const [wx, wy, wz] = lm.worldPos;
        const stemHeight = Math.max(2.6, Math.min(6.2, 1.8 - wy * 0.34));
        const headY = wy + stemHeight;
        beaconHeadPositions.set(lm.id, new THREE.Vector3(wx, headY, wz));

        const lineGeom = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(wx, wy + 0.15, wz),
          new THREE.Vector3(wx, headY, wz),
        ]);
        const isVent = lm.id === "champagne-vent" || lm.id === "challenger-deep";
        const lineMat = new THREE.LineBasicMaterial({
          color: isVent ? 0xff5500 : 0x00f0ff,
          transparent: true,
          opacity: 0.78,
        });
        const line = new THREE.Line(lineGeom, lineMat);
        scene.add(line);
        disposables.push(lineGeom, lineMat);

        const ringGeom = new THREE.RingGeometry(0.45, 0.7, 28);
        ringGeom.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
          color: isVent ? 0xff5500 : 0x00f0ff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        });
        const ring = new THREE.Mesh(ringGeom, ringMat);
        ring.position.set(wx, wy + 0.25, wz);
        scene.add(ring);
        beaconRings.set(lm.id, ring);
        disposables.push(ringGeom, ringMat);
      });

      // -----------------------------------------------------------------------
      // 3. GSAP CAMERA FOCUS & MANUAL SONAR SWEEP TRIGGERS
      // -----------------------------------------------------------------------
      manualSweepActionRef.current = () => {
        const active = SONAR_LANDMARKS.find((l) => l.id === selectedIdRef.current);
        if (active) {
          uniforms.uManualOrigin.value.set(...active.worldPos);
        } else {
          uniforms.uManualOrigin.value.set(0, -6, 0);
        }
        uniforms.uManualWaveTime.value = 0;
        uniforms.uManualWaveActive.value = 1;

        window.dispatchEvent(
          new CustomEvent("hadal:sonar-ping", {
            detail: {
              x: Number(uniforms.uManualOrigin.value.x.toFixed(2)),
              y: Number(uniforms.uManualOrigin.value.y.toFixed(2)),
              z: Number(uniforms.uManualOrigin.value.z.toFixed(2)),
            },
          }),
        );
      };

      focusLandmarkActionRef.current = (landmark: SonarLandmark | null) => {
        activeCamTween?.kill();

        const destTarget = landmark ? landmark.worldPos : DEFAULT_TARGET;
        const destCam: [number, number, number] = landmark
          ? [
              landmark.worldPos[0] + landmark.cameraOffset[0],
              Math.max(4, landmark.worldPos[1] + landmark.cameraOffset[1]),
              landmark.worldPos[2] + landmark.cameraOffset[2],
            ]
          : DEFAULT_CAM_POS;

        const proxy = {
          cx: camera.position.x,
          cy: camera.position.y,
          cz: camera.position.z,
          tx: controls.target.x,
          ty: controls.target.y,
          tz: controls.target.z,
        };

        activeCamTween = gsap.to(proxy, {
          cx: destCam[0],
          cy: destCam[1],
          cz: destCam[2],
          tx: destTarget[0],
          ty: destTarget[1],
          tz: destTarget[2],
          duration: 1.35,
          ease: "power3.inOut",
          onUpdate: () => {
            camera.position.set(proxy.cx, proxy.cy, proxy.cz);
            controls.target.set(proxy.tx, proxy.ty, proxy.tz);
            controls.update();
          },
        });
      };

      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();
      let downX = 0;
      let downY = 0;

      const onCanvasPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };

      const onCanvasPointerUp = (e: PointerEvent) => {
        if (e.button !== 0) return;
        const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
        if (dist > 5) return;

        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObject(terrainMesh, false);
        if (hits.length > 0) {
          const pt = hits[0].point;
          uniforms.uManualOrigin.value.copy(pt);
          uniforms.uManualWaveTime.value = 0;
          uniforms.uManualWaveActive.value = 1;
          window.dispatchEvent(
            new CustomEvent("hadal:sonar-ping", {
              detail: {
                x: Number(pt.x.toFixed(2)),
                y: Number(pt.y.toFixed(2)),
                z: Number(pt.z.toFixed(2)),
              },
            }),
          );
        }
      };

      renderer.domElement.addEventListener("pointerdown", onCanvasPointerDown);
      renderer.domElement.addEventListener("pointerup", onCanvasPointerUp);

      const onResize = () => {
        if (!containerRef.current) return;
        const w = containerRef.current.clientWidth || window.innerWidth;
        const h = containerRef.current.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
      };

      window.addEventListener("resize", onResize);
      const resizeObserver = new ResizeObserver(() => onResize());
      resizeObserver.observe(containerRef.current);

      const projectedVec = new THREE.Vector3();
      let prevTime = performance.now();

      const animate = (now: number) => {
        if (!mounted) return;
        const dt = Math.min(0.05, (now - prevTime) / 1000);
        prevTime = now;

        uniforms.uTime.value += dt;
        if (uniforms.uManualWaveActive.value > 0) {
          uniforms.uManualWaveTime.value += dt;
          if (uniforms.uManualWaveTime.value >= 2.25) {
            uniforms.uManualWaveActive.value = 0;
          }
        }

        // Pulse landmark base rings
        beaconRings.forEach((ring, id) => {
          const isSelected = selectedIdRef.current === id;
          const pulse = 1 + Math.sin(uniforms.uTime.value * 3.5) * 0.22;
          ring.scale.setScalar(isSelected ? pulse * 1.45 : pulse);
        });

        controls.update();
        renderer.render(scene, camera);

        // Project 3D beacon heads to 2D screen coordinates
        const w = containerRef.current?.clientWidth || window.innerWidth;
        const h = containerRef.current?.clientHeight || window.innerHeight;

        beaconHeadPositions.forEach((worldVec, id) => {
          const el = pinOverlayRefs.current[id];
          if (!el) return;

          projectedVec.copy(worldVec).project(camera);
          const behindCamera = projectedVec.z > 1;
          const sx = (projectedVec.x * 0.5 + 0.5) * w;
          const sy = (-projectedVec.y * 0.5 + 0.5) * h;

          if (behindCamera || sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) {
            el.style.opacity = "0";
            el.style.pointerEvents = "none";
          } else {
            el.style.opacity = "1";
            el.style.pointerEvents = "auto";
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        });

        rafId = window.requestAnimationFrame(animate);
      };

      rafId = window.requestAnimationFrame(animate);

      cleanupThree = () => {
        window.cancelAnimationFrame(rafId);
        activeCamTween?.kill();
        resizeObserver.disconnect();
        renderer.domElement.removeEventListener("pointerdown", onCanvasPointerDown);
        renderer.domElement.removeEventListener("pointerup", onCanvasPointerUp);
        window.removeEventListener("resize", onResize);
        controls.dispose();
        terrainGeom.dispose();
        terrainMat.dispose();
        disposables.forEach((d) => d.dispose());
        materialRef.current = null;
        renderer.renderLists?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement) {
          renderer.domElement.parentElement.removeChild(renderer.domElement);
        }
      };
    };

    initAtlas();

    return () => {
      mounted = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (cleanupThree) cleanupThree();
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div
        ref={containerRef}
        data-cursor="drag"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* 3D-Projected Interactive Landmark Pins */}
      <div data-cinema-fade className="pointer-events-none absolute inset-0 overflow-hidden">
        {SONAR_LANDMARKS.map((landmark) => {
          const isSelected = selectedLandmarkId === landmark.id;
          const isAmber =
            landmark.id === "challenger-deep" || landmark.id === "champagne-vent";
          return (
            <button
              key={landmark.id}
              ref={(el) => {
                pinOverlayRefs.current[landmark.id] = el;
              }}
              type="button"
              data-cursor="inspect"
              onClick={() => onSelectLandmark(landmark)}
              className={`group absolute top-0 left-0 flex flex-col items-center transition-opacity duration-200 will-change-transform ${
                isSelected ? "z-20" : "z-10"
              }`}
              style={{ opacity: 0 }}
            >
              <div
                className={`border backdrop-blur-xl px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] whitespace-nowrap transition-all duration-200 ${
                  isSelected
                    ? isAmber
                      ? "border-[#FF5500] bg-[#FF5500]/25 text-white shadow-[0_0_20px_rgba(255,85,0,0.45)]"
                      : "border-[#00F0FF] bg-[#00F0FF]/25 text-white shadow-[0_0_20px_rgba(0,240,255,0.45)]"
                    : "border-white/25 bg-black/65 text-white/85 group-hover:border-[#00F0FF] group-hover:text-white"
                }`}
              >
                <span className={isAmber ? "text-[#FF5500] mr-1.5" : "text-[#00F0FF] mr-1.5"}>
                  ●
                </span>
                <span className="font-bold">{landmark.name}</span>
                <span className="ml-2 text-white/60">{landmark.depthLabel}</span>
              </div>
              <div
                className={`h-2.5 w-2.5 rounded-full border mt-1 transition-transform duration-200 group-hover:scale-125 ${
                  isAmber
                    ? "border-[#FF5500] bg-[#FF5500]/60 shadow-[0_0_12px_#FF5500]"
                    : "border-[#00F0FF] bg-[#00F0FF]/60 shadow-[0_0_12px_#00F0FF]"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
