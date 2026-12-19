"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import type * as THREE from "three";
import {
  VESSEL_HOTSPOTS,
  type VesselHotspot,
  type VesselHotspotId,
  type VesselRenderMode,
} from "@/lib/vesselHotspots";

interface SubmersibleCanvasProps {
  exploded: boolean;
  renderMode: VesselRenderMode;
  selectedHotspotId: VesselHotspotId | null;
  resetTriggerCount: number;
  onSelectHotspot: (hotspot: VesselHotspot) => void;
}

const DEFAULT_CAM_POS: [number, number, number] = [5.4, 2.45, 5.75];
const DEFAULT_TARGET: [number, number, number] = [0, 0.1, 0.15];

export function SubmersibleCanvas({
  exploded,
  renderMode,
  selectedHotspotId,
  resetTriggerCount,
  onSelectHotspot,
}: SubmersibleCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pinOverlayRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const explodedRef = useRef(exploded);
  const renderModeRef = useRef<VesselRenderMode>(renderMode);
  const selectedIdRef = useRef<VesselHotspotId | null>(selectedHotspotId);

  const explodeActionRef = useRef<((expand: boolean) => void) | null>(null);
  const renderModeActionRef = useRef<((mode: VesselRenderMode) => void) | null>(null);
  const focusHotspotActionRef = useRef<((hotspot: VesselHotspot | null) => void) | null>(null);

  useEffect(() => {
    explodedRef.current = exploded;
    explodeActionRef.current?.(exploded);
  }, [exploded]);

  useEffect(() => {
    renderModeRef.current = renderMode;
    renderModeActionRef.current?.(renderMode);
  }, [renderMode]);

  useEffect(() => {
    selectedIdRef.current = selectedHotspotId;
    const found = VESSEL_HOTSPOTS.find((h) => h.id === selectedHotspotId) ?? null;
    if (found) {
      focusHotspotActionRef.current?.(found);
    }
  }, [selectedHotspotId]);

  useEffect(() => {
    if (resetTriggerCount > 0) {
      focusHotspotActionRef.current?.(null);
    }
  }, [resetTriggerCount]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let mounted = true;
    let rafId = 0;
    let activeCamTween: gsap.core.Tween | null = null;
    let activeExplodeTween: gsap.core.Tween | null = null;
    let cleanupThree: (() => void) | null = null;

    const initCAD = async () => {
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
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
      camera.position.set(...DEFAULT_CAM_POS);

      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";
      containerRef.current.appendChild(renderer.domElement);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.055;
      controls.minDistance = 3.0;
      controls.maxDistance = 14.0;
      controls.maxPolarAngle = Math.PI * 0.62;
      controls.minPolarAngle = 0.18;
      controls.target.set(...DEFAULT_TARGET);
      controls.update();

      // ---------------------------------------------------------------------
      // 1. PROCEDURAL STUDIO ENVIRONMENT REFLECTION MAP (Crisp Titanium PBR)
      // ---------------------------------------------------------------------
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x040914);

      const envPanelGeom = new THREE.PlaneGeometry(14, 5);
      const envTopMat = new THREE.MeshBasicMaterial({ color: 0xb8f4ff, side: THREE.DoubleSide });
      const envSideMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide });
      const envWarmMat = new THREE.MeshBasicMaterial({ color: 0x1a385c, side: THREE.DoubleSide });

      const topStrip = new THREE.Mesh(envPanelGeom, envTopMat);
      topStrip.position.set(0, 8, 2);
      topStrip.rotation.x = Math.PI / 2;

      const sideStrip = new THREE.Mesh(envPanelGeom, envSideMat);
      sideStrip.position.set(9, 2, 0);
      sideStrip.rotation.y = -Math.PI / 2;

      const backStrip = new THREE.Mesh(envPanelGeom, envWarmMat);
      backStrip.position.set(-8, -2, -5);
      backStrip.rotation.y = Math.PI / 3;

      envScene.add(topStrip, sideStrip, backStrip);
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
      envPanelGeom.dispose();
      envTopMat.dispose();
      envSideMat.dispose();
      envWarmMat.dispose();

      // 3-Point Engineering Bay Lighting
      const ambientLight = new THREE.AmbientLight(0x88c8e8, 0.7);
      const keyLight = new THREE.DirectionalLight(0xeefaff, 2.65);
      keyLight.position.set(7, 9, 8);
      const rimLight = new THREE.DirectionalLight(0x00f0ff, 2.1);
      rimLight.position.set(-8, 4, -7);
      const underLight = new THREE.PointLight(0xff5500, 1.15, 18);
      underLight.position.set(0, -3.5, 2.5);
      scene.add(ambientLight, keyLight, rimLight, underLight);

      // ---------------------------------------------------------------------
      // 2. MATERIALS (TITANIUM PBR vs X-RAY WIREFRAME SHADER)
      // ---------------------------------------------------------------------
      const disposables = new Set<{ dispose: () => void }>();

      const matTitanium = new THREE.MeshStandardMaterial({
        color: 0x9ab0c7,
        metalness: 0.92,
        roughness: 0.22,
      });
      const matTitaniumDark = new THREE.MeshStandardMaterial({
        color: 0x4b5b6e,
        metalness: 0.88,
        roughness: 0.34,
      });
      const matFoamCarbon = new THREE.MeshStandardMaterial({
        color: 0x0d1526,
        metalness: 0.32,
        roughness: 0.56,
      });
      const matFoamTrim = new THREE.MeshStandardMaterial({
        color: 0x00f0ff,
        emissive: 0x00f0ff,
        emissiveIntensity: 0.95,
        metalness: 0.4,
        roughness: 0.25,
      });
      const matViewportGlass = new THREE.MeshStandardMaterial({
        color: 0x083854,
        emissive: 0x00a8cc,
        emissiveIntensity: 0.35,
        metalness: 0.15,
        roughness: 0.08,
        transparent: true,
        opacity: 0.82,
      });
      const matFloodLens = new THREE.MeshStandardMaterial({
        color: 0xe8fcff,
        emissive: 0x00f0ff,
        emissiveIntensity: 1.5,
        roughness: 0.1,
      });
      const matAmberAccent = new THREE.MeshStandardMaterial({
        color: 0xff5500,
        emissive: 0xff5500,
        emissiveIntensity: 0.85,
        metalness: 0.5,
        roughness: 0.3,
      });

      const xrayUniforms = {
        uTime: { value: 0 },
      };

      const matXrayShell = new THREE.ShaderMaterial({
        uniforms: xrayUniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormalView = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vec3 N = normalize(vNormalView);
            vec3 V = normalize(vViewPos);
            float fresnel = pow(1.0 - abs(dot(N, V)), 2.1);
            float scan = 0.85 + 0.15 * sin(vViewPos.y * 14.0 - uTime * 3.2);
            vec3 col = mix(vec3(0.0, 0.45, 0.72), vec3(0.0, 0.94, 1.0), fresnel) * scan;
            gl_FragColor = vec4(col, 0.12 + fresnel * 0.65);
          }
        `,
      });

      const matXrayWire = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        wireframe: true,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });

      const matXrayCore = new THREE.ShaderMaterial({
        uniforms: xrayUniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormalView = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vec3 N = normalize(vNormalView);
            vec3 V = normalize(vViewPos);
            float fresnel = pow(1.0 - abs(dot(N, V)), 1.7);
            vec3 col = mix(vec3(0.0, 0.85, 1.0), vec3(1.0, 0.42, 0.1), fresnel * 0.55);
            gl_FragColor = vec4(col, 0.24 + fresnel * 0.72);
          }
        `,
      });

      [
        matTitanium,
        matTitaniumDark,
        matFoamCarbon,
        matFoamTrim,
        matViewportGlass,
        matFloodLens,
        matAmberAccent,
        matXrayShell,
        matXrayWire,
        matXrayCore,
      ].forEach((m) => disposables.add(m));

      interface SwappableMesh {
        mesh: THREE.Mesh;
        pbrMat: THREE.Material;
        xrayMat: THREE.Material;
        wireOverlay?: THREE.Mesh;
      }
      const swappables: SwappableMesh[] = [];

      const registerMesh = (
        geom: THREE.BufferGeometry,
        pbrMat: THREE.Material,
        xrayMat: THREE.Material = matXrayShell,
        withWireOverlay = true,
      ) => {
        disposables.add(geom);
        const mesh = new THREE.Mesh(geom, pbrMat);
        if (withWireOverlay) {
          const wireOverlay = new THREE.Mesh(geom, matXrayWire);
          wireOverlay.visible = false;
          mesh.add(wireOverlay);
          swappables.push({ mesh, pbrMat, xrayMat, wireOverlay });
        } else {
          swappables.push({ mesh, pbrMat, xrayMat });
        }
        return mesh;
      };

      // ---------------------------------------------------------------------
      // 3. CONSTRUCT HADAL-IV DEEP SUBMERSIBLE CAD ASSEMBLY
      // ---------------------------------------------------------------------
      const vesselRoot = new THREE.Group();
      scene.add(vesselRoot);

      // A. CENTRAL TITANIUM PRESSURE SPHERE (+ Viewport & Conning Hatch)
      const pressureSphereGroup = new THREE.Group();
      vesselRoot.add(pressureSphereGroup);

      const sphereMesh = registerMesh(
        new THREE.SphereGeometry(0.98, 64, 48),
        matTitanium,
        matXrayCore,
      );
      pressureSphereGroup.add(sphereMesh);

      // Equator weld flange ring + 20 radial bolts
      const eqRing = registerMesh(
        new THREE.TorusGeometry(0.985, 0.025, 14, 72),
        matTitaniumDark,
        matXrayCore,
        false,
      );
      eqRing.rotation.x = Math.PI / 2;
      pressureSphereGroup.add(eqRing);

      const boltGeom = new THREE.CylinderGeometry(0.016, 0.016, 0.05, 8);
      disposables.add(boltGeom);
      for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * Math.PI * 2;
        const bolt = registerMesh(boltGeom, matTitanium, matXrayCore, false);
        bolt.position.set(Math.cos(angle) * 0.99, 0, Math.sin(angle) * 0.99);
        bolt.rotation.z = Math.PI / 2;
        bolt.rotation.y = -angle;
        pressureSphereGroup.add(bolt);
      }

      // Recessed Bow Viewport Cone & Acrylic Dome
      const viewportGroup = new THREE.Group();
      viewportGroup.position.set(0, -0.05, 0.92);
      pressureSphereGroup.add(viewportGroup);

      const vpBezel = registerMesh(
        new THREE.CylinderGeometry(0.32, 0.39, 0.16, 36),
        matTitaniumDark,
        matXrayCore,
      );
      vpBezel.rotation.x = Math.PI / 2;
      viewportGroup.add(vpBezel);

      const vpRing = registerMesh(
        new THREE.TorusGeometry(0.31, 0.022, 12, 48),
        matFoamTrim,
        matXrayCore,
        false,
      );
      vpRing.position.z = 0.08;
      viewportGroup.add(vpRing);

      const vpGlass = registerMesh(
        new THREE.SphereGeometry(0.27, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.45),
        matViewportGlass,
        matXrayCore,
        false,
      );
      vpGlass.rotation.x = Math.PI / 2;
      vpGlass.position.z = 0.01;
      viewportGroup.add(vpGlass);

      // Top Conning Hatch Collar
      const hatchCollar = registerMesh(
        new THREE.CylinderGeometry(0.31, 0.36, 0.18, 32),
        matTitaniumDark,
        matXrayCore,
      );
      hatchCollar.position.set(0, 0.98, 0);
      pressureSphereGroup.add(hatchCollar);

      const hatchCap = registerMesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.05, 32),
        matTitanium,
        matXrayCore,
      );
      hatchCap.position.set(0, 1.09, 0);
      pressureSphereGroup.add(hatchCap);

      // B. OUTER SYNTACTIC FOAM FAIRING & BALLAST SKIDS (4 Sub-Assemblies)
      const dorsalFairingGroup = new THREE.Group();
      const leftFairingGroup = new THREE.Group();
      const rightFairingGroup = new THREE.Group();
      const skidFrameGroup = new THREE.Group();
      vesselRoot.add(
        dorsalFairingGroup,
        leftFairingGroup,
        rightFairingGroup,
        skidFrameGroup,
      );

      // Upper Dorsal Fairing Deck + Sail + Acoustic Transponder Mast
      const dorsalHull = registerMesh(
        new THREE.BoxGeometry(1.48, 0.42, 3.35),
        matFoamCarbon,
      );
      dorsalHull.position.set(0, 0.94, -0.18);
      dorsalFairingGroup.add(dorsalHull);

      const dorsalNoseCap = registerMesh(
        new THREE.CylinderGeometry(0.35, 0.72, 0.72, 24),
        matFoamCarbon,
      );
      dorsalNoseCap.rotation.x = Math.PI / 2;
      dorsalNoseCap.scale.set(1.02, 1, 0.35);
      dorsalNoseCap.position.set(0, 0.94, 1.78);
      dorsalFairingGroup.add(dorsalNoseCap);

      const dorsalSpineStrip = registerMesh(
        new THREE.BoxGeometry(0.08, 0.04, 3.1),
        matFoamTrim,
        matXrayShell,
        false,
      );
      dorsalSpineStrip.position.set(0, 1.16, -0.15);
      dorsalFairingGroup.add(dorsalSpineStrip);

      // Dorsal Sail Fin & Acoustic Mast
      const sailFin = registerMesh(
        new THREE.BoxGeometry(0.22, 0.68, 1.08),
        matFoamCarbon,
      );
      sailFin.position.set(0, 1.46, -0.42);
      dorsalFairingGroup.add(sailFin);

      const sailBeacon = registerMesh(
        new THREE.CylinderGeometry(0.04, 0.055, 0.34, 16),
        matTitanium,
      );
      sailBeacon.position.set(0, 1.94, -0.58);
      dorsalFairingGroup.add(sailBeacon);

      const beaconStrobe = registerMesh(
        new THREE.SphereGeometry(0.048, 16, 16),
        matAmberAccent,
        matXrayCore,
        false,
      );
      beaconStrobe.position.set(0, 2.13, -0.58);
      dorsalFairingGroup.add(beaconStrobe);

      // Port & Starboard Syntactic Foam Side Cowlings
      const buildSideCowling = (side: -1 | 1, targetGroup: THREE.Group) => {
        const mainPlate = registerMesh(
          new THREE.BoxGeometry(0.46, 1.16, 3.28),
          matFoamCarbon,
        );
        mainPlate.position.set(side * 1.12, 0.08, -0.2);
        targetGroup.add(mainPlate);

        const noseBevel = registerMesh(
          new THREE.BoxGeometry(0.38, 0.96, 0.68),
          matFoamCarbon,
        );
        noseBevel.position.set(side * 1.0, 0.08, 1.62);
        noseBevel.rotation.y = side * -0.26;
        targetGroup.add(noseBevel);

        const sternTaper = registerMesh(
          new THREE.BoxGeometry(0.34, 0.88, 0.82),
          matFoamCarbon,
        );
        sternTaper.position.set(side * 0.94, 0.1, -2.08);
        sternTaper.rotation.y = side * 0.3;
        targetGroup.add(sternTaper);

        // Cyan technical accent strip along flank
        const accentStrip = registerMesh(
          new THREE.BoxGeometry(0.03, 0.055, 2.9),
          matFoamTrim,
          matXrayShell,
          false,
        );
        accentStrip.position.set(side * 1.36, 0.24, -0.15);
        targetGroup.add(accentStrip);

        // Machined titanium vent rib frames
        for (let r = 0; r < 3; r++) {
          const rib = registerMesh(
            new THREE.BoxGeometry(0.06, 0.36, 0.08),
            matTitaniumDark,
          );
          rib.position.set(side * 1.35, -0.16, -0.95 + r * 0.38);
          targetGroup.add(rib);
        }
      };

      buildSideCowling(-1, leftFairingGroup);
      buildSideCowling(1, rightFairingGroup);

      // Lower Landing Skids & Ballast Keel Cradle
      [-1, 1].forEach((side) => {
        const skidRail = registerMesh(
          new THREE.CylinderGeometry(0.055, 0.055, 3.65, 16),
          matTitaniumDark,
        );
        skidRail.rotation.x = Math.PI / 2;
        skidRail.position.set(side * 0.95, -1.16, -0.15);
        skidFrameGroup.add(skidRail);

        const frontStrut = registerMesh(
          new THREE.CylinderGeometry(0.04, 0.04, 0.56, 12),
          matTitanium,
        );
        frontStrut.position.set(side * 0.95, -0.88, 0.92);
        frontStrut.rotation.x = -0.25;
        skidFrameGroup.add(frontStrut);

        const rearStrut = registerMesh(
          new THREE.CylinderGeometry(0.04, 0.04, 0.56, 12),
          matTitanium,
        );
        rearStrut.position.set(side * 0.95, -0.88, -1.25);
        rearStrut.rotation.x = 0.25;
        skidFrameGroup.add(rearStrut);
      });

      const ballastKeel = registerMesh(
        new THREE.BoxGeometry(1.36, 0.22, 1.95),
        matTitaniumDark,
      );
      ballastKeel.position.set(0, -1.04, -0.28);
      skidFrameGroup.add(ballastKeel);

      const ballastWeight = registerMesh(
        new THREE.BoxGeometry(0.92, 0.14, 0.72),
        matAmberAccent,
        matXrayCore,
        false,
      );
      ballastWeight.position.set(0, -1.18, -0.28);
      skidFrameGroup.add(ballastWeight);

      // C. DUAL VECTORED THRUSTER PODS + AFT STABILIZERS
      const leftThrusterPod = new THREE.Group();
      const rightThrusterPod = new THREE.Group();
      const sternTailGroup = new THREE.Group();
      vesselRoot.add(leftThrusterPod, rightThrusterPod, sternTailGroup);

      const impellerMeshes: THREE.Object3D[] = [];

      const buildThrusterPod = (side: -1 | 1, podGroup: THREE.Group) => {
        podGroup.position.set(side * 1.66, 0.12, -1.05);

        const pylon = registerMesh(
          new THREE.BoxGeometry(0.54, 0.11, 0.34),
          matTitaniumDark,
        );
        pylon.position.set(-side * 0.24, 0, 0);
        podGroup.add(pylon);

        // Kort-nozzle shroud
        const shroud = registerMesh(
          new THREE.CylinderGeometry(0.34, 0.31, 0.44, 32, 1, true),
          matFoamCarbon,
        );
        shroud.rotation.x = Math.PI / 2;
        podGroup.add(shroud);

        const frontLip = registerMesh(
          new THREE.TorusGeometry(0.34, 0.025, 12, 36),
          matTitanium,
          matXrayShell,
          false,
        );
        frontLip.position.z = 0.22;
        podGroup.add(frontLip);

        const glowRing = registerMesh(
          new THREE.TorusGeometry(0.31, 0.014, 10, 36),
          matFoamTrim,
          matXrayCore,
          false,
        );
        glowRing.position.z = -0.22;
        podGroup.add(glowRing);

        // Central motor nacelle + 4-blade impeller
        const motorHub = registerMesh(
          new THREE.CylinderGeometry(0.085, 0.07, 0.48, 18),
          matTitanium,
        );
        motorHub.rotation.x = Math.PI / 2;
        podGroup.add(motorHub);

        const impeller = new THREE.Group();
        const bladeGeom = new THREE.BoxGeometry(0.24, 0.018, 0.085);
        disposables.add(bladeGeom);
        for (let b = 0; b < 4; b++) {
          const blade = registerMesh(bladeGeom, matTitanium, matXrayCore, false);
          const ang = (b / 4) * Math.PI * 2;
          blade.position.set(Math.cos(ang) * 0.15, Math.sin(ang) * 0.15, -0.02);
          blade.rotation.z = ang;
          blade.rotation.x = 0.42;
          impeller.add(blade);
        }
        podGroup.add(impeller);
        impellerMeshes.push(impeller);
      };

      buildThrusterPod(-1, leftThrusterPod);
      buildThrusterPod(1, rightThrusterPod);

      // Stern Tail Cone & Cruciform Stabilizers
      const sternCone = registerMesh(
        new THREE.ConeGeometry(0.56, 1.05, 24),
        matFoamCarbon,
      );
      sternCone.rotation.x = -Math.PI / 2;
      sternCone.position.set(0, 0.12, -2.52);
      sternTailGroup.add(sternCone);

      const vertFin = registerMesh(
        new THREE.BoxGeometry(0.06, 1.15, 0.56),
        matFoamCarbon,
      );
      vertFin.position.set(0, 0.14, -2.55);
      sternTailGroup.add(vertFin);

      const horizFin = registerMesh(
        new THREE.BoxGeometry(1.36, 0.06, 0.52),
        matFoamCarbon,
      );
      horizFin.position.set(0, 0.12, -2.55);
      sternTailGroup.add(horizFin);

      // D. FORWARD LED FLOODLIGHT ARRAY & ARTICULATED ROBOTIC SAMPLING ARM
      const floodlightGroup = new THREE.Group();
      const roboticArmGroup = new THREE.Group();
      vesselRoot.add(floodlightGroup, roboticArmGroup);

      // Overhead Forward Floodlight Truss + 4 Collimated LED Pods
      const lightBar = registerMesh(
        new THREE.CylinderGeometry(0.038, 0.038, 1.38, 16),
        matTitanium,
      );
      lightBar.rotation.z = Math.PI / 2;
      lightBar.position.set(0, 0.88, 2.15);
      floodlightGroup.add(lightBar);

      [-0.52, -0.18, 0.18, 0.52].forEach((lx) => {
        const armMount = registerMesh(
          new THREE.BoxGeometry(0.06, 0.08, 0.24),
          matTitaniumDark,
        );
        armMount.position.set(lx, 0.9, 2.02);
        floodlightGroup.add(armMount);

        const can = registerMesh(
          new THREE.CylinderGeometry(0.085, 0.075, 0.2, 20),
          matTitaniumDark,
        );
        can.rotation.x = Math.PI / 2 + 0.18;
        can.position.set(lx, 0.88, 2.24);
        floodlightGroup.add(can);

        const lens = registerMesh(
          new THREE.CircleGeometry(0.07, 20),
          matFloodLens,
          matXrayCore,
          false,
        );
        lens.position.set(lx, 0.86, 2.34);
        lens.rotation.x = 0.18;
        floodlightGroup.add(lens);
      });

      // Articulated 3-Segment Hydraulic Robotic Sampling Arm (Lower Starboard Bow)
      roboticArmGroup.position.set(0.68, -0.62, 1.25);

      const shoulderBase = registerMesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.16, 18),
        matTitaniumDark,
      );
      roboticArmGroup.add(shoulderBase);

      const upperArm = registerMesh(
        new THREE.BoxGeometry(0.09, 0.09, 0.72),
        matTitanium,
      );
      upperArm.position.set(0.04, -0.04, 0.36);
      upperArm.rotation.y = -0.16;
      upperArm.rotation.x = 0.14;
      roboticArmGroup.add(upperArm);

      const elbowJoint = registerMesh(
        new THREE.SphereGeometry(0.075, 16, 16),
        matTitaniumDark,
      );
      elbowJoint.position.set(0.1, -0.09, 0.7);
      roboticArmGroup.add(elbowJoint);

      const forearm = registerMesh(
        new THREE.BoxGeometry(0.072, 0.072, 0.62),
        matTitanium,
      );
      forearm.position.set(-0.02, -0.04, 0.98);
      forearm.rotation.y = 0.28;
      forearm.rotation.x = -0.1;
      roboticArmGroup.add(forearm);

      const clawJawA = registerMesh(
        new THREE.BoxGeometry(0.026, 0.04, 0.22),
        matAmberAccent,
        matXrayCore,
        false,
      );
      clawJawA.position.set(-0.15, -0.02, 1.32);
      clawJawA.rotation.y = 0.42;
      roboticArmGroup.add(clawJawA);

      const clawJawB = registerMesh(
        new THREE.BoxGeometry(0.026, 0.04, 0.22),
        matAmberAccent,
        matXrayCore,
        false,
      );
      clawJawB.position.set(-0.04, -0.02, 1.34);
      clawJawB.rotation.y = -0.08;
      roboticArmGroup.add(clawJawB);

      // ---------------------------------------------------------------------
      // 4. TECHNICAL CAD FLOOR CALIBRATION RINGS
      // ---------------------------------------------------------------------
      const gridHelper = new THREE.GridHelper(16, 24, 0x00f0ff, 0x0c2440);
      gridHelper.position.y = -1.72;
      (gridHelper.material as THREE.Material).transparent = true;
      (gridHelper.material as THREE.Material).opacity = 0.22;
      scene.add(gridHelper);
      disposables.add(gridHelper.geometry);
      if (Array.isArray(gridHelper.material)) {
        gridHelper.material.forEach((m) => disposables.add(m));
      } else {
        disposables.add(gridHelper.material);
      }

      const ringFloorGeom = new THREE.RingGeometry(2.65, 2.68, 72);
      ringFloorGeom.rotateX(-Math.PI / 2);
      const ringFloorMat = new THREE.MeshBasicMaterial({
        color: 0x00f0ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
      });
      const ringFloor = new THREE.Mesh(ringFloorGeom, ringFloorMat);
      ringFloor.position.y = -1.7;
      scene.add(ringFloor);
      disposables.add(ringFloorGeom);
      disposables.add(ringFloorMat);

      // ---------------------------------------------------------------------
      // 5. GSAP EXPLODED VIEW, RENDER MODE & CAMERA FOCUS ACTIONS
      // ---------------------------------------------------------------------
      const explodeState = { t: explodedRef.current ? 1 : 0 };

      const applyExplode = (t: number) => {
        pressureSphereGroup.position.set(0, 0, t * 0.42);
        dorsalFairingGroup.position.set(0, t * 1.48, 0);
        leftFairingGroup.position.set(-t * 1.55, 0, 0);
        rightFairingGroup.position.set(t * 1.55, 0, 0);
        skidFrameGroup.position.set(0, -t * 1.32, 0);
        leftThrusterPod.position.set(-1.66 - t * 1.25, 0.12, -1.05 - t * 0.45);
        rightThrusterPod.position.set(1.66 + t * 1.25, 0.12, -1.05 - t * 0.45);
        sternTailGroup.position.set(0, 0, -t * 1.25);
        floodlightGroup.position.set(0, t * 0.72, t * 1.05);
        roboticArmGroup.position.set(0.68 + t * 0.85, -0.62 - t * 0.35, 1.25 + t * 0.65);
      };

      applyExplode(explodeState.t);

      explodeActionRef.current = (expand: boolean) => {
        activeExplodeTween?.kill();
        activeExplodeTween = gsap.to(explodeState, {
          t: expand ? 1 : 0,
          duration: 1.15,
          ease: "power3.inOut",
          onUpdate: () => applyExplode(explodeState.t),
        });
      };

      renderModeActionRef.current = (mode: VesselRenderMode) => {
        const isXray = mode === "XRAY";
        swappables.forEach((item) => {
          item.mesh.material = isXray ? item.xrayMat : item.pbrMat;
          if (item.wireOverlay) {
            item.wireOverlay.visible = isXray;
          }
        });
      };

      renderModeActionRef.current(renderModeRef.current);

      focusHotspotActionRef.current = (hotspot: VesselHotspot | null) => {
        activeCamTween?.kill();
        const destCam = hotspot ? hotspot.cameraPos : DEFAULT_CAM_POS;
        const destTarget = hotspot ? hotspot.cameraTarget : DEFAULT_TARGET;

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
          duration: 1.25,
          ease: "power3.inOut",
          onUpdate: () => {
            camera.position.set(proxy.cx, proxy.cy, proxy.cz);
            controls.target.set(proxy.tx, proxy.ty, proxy.tz);
            controls.update();
          },
        });
      };

      // Hotspot parent group mapping so 2D pins track exploded CAD parts!
      const hotspotParentMap: Record<VesselHotspotId, THREE.Group> = {
        "pressure-sphere": pressureSphereGroup,
        "syntactic-foam": dorsalFairingGroup,
        "floodlight-array": floodlightGroup,
        "thruster-pods": rightThrusterPod,
      };

      const hotspotLocalOffsets: Record<VesselHotspotId, THREE.Vector3> = {
        "pressure-sphere": new THREE.Vector3(0, 0.25, 0.98),
        "syntactic-foam": new THREE.Vector3(0, 1.18, -0.35),
        "floodlight-array": new THREE.Vector3(0, 0.92, 2.3),
        "thruster-pods": new THREE.Vector3(0, 0.36, 0),
      };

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

      const worldVec = new THREE.Vector3();
      const projectedVec = new THREE.Vector3();
      let prevTime = performance.now();

      const animate = (now: number) => {
        if (!mounted) return;
        const dt = Math.min(0.05, (now - prevTime) / 1000);
        prevTime = now;

        xrayUniforms.uTime.value += dt;

        // Gentle zero-gravity hover & thruster impeller rotation
        vesselRoot.position.y = Math.sin(xrayUniforms.uTime.value * 1.1) * 0.055;
        impellerMeshes.forEach((imp, i) => {
          imp.rotation.z += dt * (i === 0 ? 4.5 : -4.5);
        });

        controls.update();
        renderer.render(scene, camera);

        // Project 3D CAD hotspot anchors onto 2D viewport coordinates
        const w = containerRef.current?.clientWidth || window.innerWidth;
        const h = containerRef.current?.clientHeight || window.innerHeight;

        VESSEL_HOTSPOTS.forEach((hs) => {
          const el = pinOverlayRefs.current[hs.id];
          if (!el) return;

          const parent = hotspotParentMap[hs.id];
          worldVec.copy(hotspotLocalOffsets[hs.id]);
          parent.localToWorld(worldVec);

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
        activeExplodeTween?.kill();
        resizeObserver.disconnect();
        window.removeEventListener("resize", onResize);
        controls.dispose();
        envRT.dispose();
        disposables.forEach((d) => d.dispose());
        renderer.renderLists?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement) {
          renderer.domElement.parentElement.removeChild(renderer.domElement);
        }
      };
    };

    initCAD();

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

      {/* 3D-Projected Engineering Hotspot Pins */}
      <div data-cinema-fade className="pointer-events-none absolute inset-0 overflow-hidden">
        {VESSEL_HOTSPOTS.map((hs, idx) => {
          const isSelected = selectedHotspotId === hs.id;
          return (
            <button
              key={hs.id}
              ref={(el) => {
                pinOverlayRefs.current[hs.id] = el;
              }}
              type="button"
              data-cursor="inspect"
              onClick={() => onSelectHotspot(hs)}
              className={`group absolute top-0 left-0 flex flex-col items-center transition-opacity duration-200 will-change-transform ${
                isSelected ? "z-20" : "z-10"
              }`}
              style={{ opacity: 0 }}
            >
              <div
                className={`border backdrop-blur-xl px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] whitespace-nowrap transition-all duration-200 flex items-center gap-1.5 ${
                  isSelected
                    ? "border-[#00F0FF] bg-[#00F0FF]/25 text-white shadow-[0_0_20px_rgba(0,240,255,0.45)]"
                    : "border-white/25 bg-black/70 text-white/85 group-hover:border-[#00F0FF] group-hover:text-white"
                }`}
              >
                <span className="text-[#00F0FF] font-bold">0{idx + 1}</span>
                <span className="text-white/30">{"//"}</span>
                <span className="font-bold">{hs.label}</span>
              </div>
              <div className="h-3.5 w-px bg-[#00F0FF]/65" />
              <div
                className={`h-2.5 w-2.5 rounded-full border transition-transform duration-200 group-hover:scale-125 ${
                  isSelected
                    ? "border-white bg-[#00F0FF] shadow-[0_0_12px_#00F0FF]"
                    : "border-[#00F0FF] bg-[#00F0FF]/55 shadow-[0_0_10px_#00F0FF]"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
