"use client";

import { usePathname } from "next/navigation";
import { TrenchWebGLScene } from "@/components/engine/TrenchWebGLScene";

/**
 * Mounts the shared 3D Trench + Marine Snow WebGL scene on all routes except /sonar,
 * where BathymetricAtlasCanvas owns the full-viewport interactive 3D observatory.
 */
export function SceneStage() {
  const pathname = usePathname();
  if (pathname === "/sonar") {
    return null;
  }
  return <TrenchWebGLScene />;
}
