import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Shared "clay" look: glossy physical material, soft room lighting, ACES tone mapping, transparent background. */

export interface StageOptions {
  dpr: number;
  fov?: number;
  exposure?: number;
  envIntensity?: number;
  /** Needed only by the asset renderer (scripts/render-3d.html) that reads the canvas back. */
  preserve?: boolean;
}

export function createStage(canvas: HTMLCanvasElement, o: StageOptions) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!o.preserve });
  renderer.setPixelRatio(o.dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = o.exposure ?? 0.92;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = o.envIntensity ?? 0.55;
  pm.dispose();
  const camera = new THREE.PerspectiveCamera(o.fov ?? 30, 1, 0.1, 100);
  camera.position.set(0, 0, 9);
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-3, 5, 6);
  scene.add(key);
  return { renderer, scene, camera };
}

export function clayMaterial(color: number, extra: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    sheen: 0.4,
    sheenColor: new THREE.Color(0xffffff),
    ...extra,
  });
}

/** Small deterministic PRNG so the poster and the live scene start from the same pellets. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
