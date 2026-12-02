import * as THREE from 'three';
import { clayMaterial, createStage, mulberry32 } from './clay';

/** Glossy "clay" capsule that opens and spills white pellets (procedural, code only). */
export interface CapsuleOptions {
  /** Colour of the first half and of the second half (sRGB hex). */
  a?: number;
  b?: number;
  pellets?: number;
  tilt?: number;
  /** How far the halves open (1 = hero). */
  spread?: number;
  /** Camera distance and vertical offset of the capsule. */
  z?: number;
  y?: number;
  /** Render a single frame at `time` seconds (posters and the asset renderer). */
  still?: boolean;
  time?: number;
  /** Fixed pixel ratio (default: min(devicePixelRatio, 2), 1.5 on phones). */
  dpr?: number;
  seed?: number;
  /** Mouse parallax and scroll listeners are skipped when false (asset renderer). */
  interactive?: boolean;
  preserve?: boolean;
  onFirstFrame?: () => void;
}

export interface CapsuleApi {
  setScroll: (v: number) => void;
  dispose: () => void;
}

/** Seconds into the opening animation at which the poster is captured and the live scene starts (already open). */
export const CAPSULE_START = 2.4;

const R = 0.62;
const L = 1.1;
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

export function mountCapsule(canvas: HTMLCanvasElement, o: CapsuleOptions = {}): CapsuleApi {
  const cfg = { a: 0xf4f6f5, b: 0x13a06c, pellets: 26, tilt: -0.55, spread: 1, z: 11, y: 0.1, seed: 7, interactive: true, ...o };
  const phone = window.matchMedia('(max-width: 767px)').matches;
  const dpr = o.dpr ?? Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
  const { renderer, scene, camera } = createStage(canvas, { dpr, preserve: o.preserve });
  const rnd = mulberry32(cfg.seed);

  const half = (color: number, flip: boolean) => {
    const g = new THREE.Group();
    // little sheen: with white sheen the saturated halves wash out to pastel
    const mat = clayMaterial(color, { sheen: 0.1, roughness: 0.3 });
    const inner = new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, side: THREE.BackSide });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 64, 1, true), mat);
    const cylIn = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.985, R * 0.985, L, 64, 1, true), inner);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    cap.position.y = L / 2;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R * 0.993, 0.012, 12, 64), mat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = -L / 2;
    g.add(cyl, cylIn, cap, lip);
    if (flip) g.rotation.z = Math.PI;
    const wrap = new THREE.Group();
    wrap.add(g);
    return wrap;
  };

  const rig = new THREE.Group();
  scene.add(rig);
  const A = half(cfg.a, false);
  const B = half(cfg.b, true);
  rig.add(A, B);
  rig.rotation.z = cfg.tilt;

  const pelletMat = clayMaterial(0xffffff, { roughness: 0.35, clearcoat: 0.6, sheen: 0 });
  const pGeo = new THREE.SphereGeometry(0.11, 24, 16);
  const pellets = Array.from({ length: cfg.pellets }, () => {
    const m = new THREE.Mesh(pGeo, pelletMat);
    m.scale.setScalar(0.7 + rnd() * 0.6);
    rig.add(m);
    return { m, t: rnd(), x: (rnd() - 0.5) * 0.9, z: (rnd() - 0.5) * 0.9, sp: 0.6 + rnd() * 0.8, ph: rnd() * 6.28 };
  });

  const target = { x: 0, y: 0 };
  const cur = { x: 0, y: 0 };
  let scroll = 0;
  const ac = new AbortController();
  if (cfg.interactive && !o.still) {
    // only a real mouse tilts the capsule: touch screens would "stick" at the last tap
    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        target.x = e.clientX / window.innerWidth - 0.5;
        target.y = e.clientY / window.innerHeight - 0.5;
      },
      { passive: true, signal: ac.signal },
    );
  }

  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = cfg.z;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(() => {
    resize();
    if (o.still) draw(o.time ?? CAPSULE_START);
  });
  ro.observe(canvas);

  function draw(t: number) {
    const open = ease((t - 0.3) / 1.4) * (0.55 + scroll * 0.35) * cfg.spread;
    A.position.y = 0.55 + open * 1.05;
    B.position.y = -0.55 - open * 1.05;
    A.rotation.z = open * 0.22;
    B.rotation.z = -open * 0.12;
    cur.x += (target.x - cur.x) * 0.05;
    cur.y += (target.y - cur.y) * 0.05;
    rig.rotation.y = cur.x * 0.6 + Math.sin(t * 0.5) * 0.08;
    rig.rotation.x = cur.y * 0.4;
    rig.position.y = cfg.y + Math.sin(t * 0.8) * 0.06 + scroll * 0.3;
    const gap = Math.max(0, A.position.y - B.position.y - 1.1);
    for (const p of pellets) {
      const k = (p.t + t * 0.08 * p.sp) % 1;
      const y = B.position.y + L * 0.2 + gap * (0.9 - k) + 0.05;
      const fan = 0.25 + k * 0.9;
      p.m.position.set(p.x * fan + Math.sin(t * p.sp + p.ph) * 0.04, y, p.z * fan);
      p.m.visible = open > 0.08;
    }
    renderer.render(scene, camera);
  }

  let first = true;
  const frame = (t: number) => {
    draw(t);
    if (first) {
      first = false;
      o.onFirstFrame?.();
    }
  };

  if (o.still) {
    frame(o.time ?? CAPSULE_START);
    return { setScroll: () => undefined, dispose: () => renderer.dispose() };
  }

  let visible = true;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible || document.hidden) return;
    frame(CAPSULE_START + clock.getElapsedTime());
  });

  return {
    setScroll: (v: number) => (scroll = v),
    dispose: () => {
      renderer.setAnimationLoop(null);
      ac.abort();
      io.disconnect();
      ro.disconnect();
      renderer.dispose();
    },
  };
}
