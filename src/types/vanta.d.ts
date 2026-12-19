declare module "vanta/dist/vanta.fog.min" {
  import type * as THREE from "three";

  export interface VantaFogOptions {
    el: HTMLElement | string;
    THREE?: typeof THREE;
    mouseControls?: boolean;
    touchControls?: boolean;
    gyroControls?: boolean;
    minHeight?: number;
    minWidth?: number;
    scale?: number;
    scaleMobile?: number;
    highlightColor?: number | string;
    midtoneColor?: number | string;
    lowlightColor?: number | string;
    baseColor?: number | string;
    backgroundColor?: number | string;
    backgroundAlpha?: number;
    blurFactor?: number;
    speed?: number;
    zoom?: number;
    forceAnimate?: boolean;
    mouseEase?: boolean;
  }

  export interface VantaFogInstance {
    options: VantaFogOptions;
    setOptions: (options: Partial<VantaFogOptions>) => void;
    resize: () => void;
    destroy: () => void;
  }

  const FOG: (options: VantaFogOptions) => VantaFogInstance;
  export default FOG;
}
