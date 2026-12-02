import * as THREE from 'three';

/**
 * The FS+ brand mark rebuilt from instanced 3D capsules (procedural, code only).
 * Targets come from rasterising the real SVG mark; each capsule springs to its slot, the cursor
 * pushes them away (mouse only), and the "+" in the navy disc is drawn with a dense row of LEDs.
 * Nothing is allocated inside the frame loop.
 */

export interface PillLogoApi {
  /** 0..1 progress of the hero scroll: the mark tilts and scatters. */
  setScroll(v: number): void;
}

export interface PillLogoOptions {
  /** Render one settled, lit frame (used for the poster and as a still frame). */
  still?: boolean;
  /** Poster render: logo centred at the origin, desktop camera, no pointer. */
  poster?: boolean;
  /** Overrides the pixel ratio (poster render). */
  dpr?: number;
  /** The element (the hero poster) whose box says where the mark sits on the canvas; its width is the 2.6 world-unit frame. */
  anchor?: HTMLElement | null;
  /** Called right after the first frame has been drawn. */
  onFirstFrame?: () => void;
}

const MARK_URL = new URL('brand/farmasousa-mark.svg', document.baseURI).href;
/** The poster frame holds the mark plus a small margin: 2.6 x 2.24 world units (see scripts/render-hero-poster.mjs). */
const FRAME_W = 2.6;
/** The origin is the centre of the green square (SVG x = 50). The poster was rendered with the frame centred on the whole mark (x = 59.5): 9.5 SVG units = 0.19 world units. */
const SQUARE_OFFSET = 0.19;
const CAM_Z = 7.2;
const KIND_GREEN = 0;
const KIND_WHITE = 1;
const KIND_NAVY = 2;

interface Sample {
  x: number;
  y: number;
  kind: number;
}

async function sampleMark(step: number): Promise<Sample[]> {
  const img = new Image();
  img.src = MARK_URL;
  await img.decode();
  const W = 484;
  const H = 408; // viewBox 121x102 x4
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  const pts: Sample[] = [];
  for (let py = step / 2; py < H; py += step) {
    for (let px = step / 2; px < W; px += step * 0.86) {
      const ox = px + ((Math.round(py / step) % 2) * step) / 2;
      const jx = Math.min(W - 1, Math.max(0, Math.round(ox + (Math.random() - 0.5) * step * 0.35)));
      const jy = Math.min(H - 1, Math.max(0, Math.round(py + (Math.random() - 0.5) * step * 0.35)));
      const i = (jy * W + jx) * 4;
      if (d[i + 3] < 200) continue;
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      let kind: number;
      if (r > 220 && g > 220 && b > 220) kind = KIND_WHITE;
      else if (g > 150 && r < 90) kind = KIND_GREEN;
      else if (b > 70 && r < 40) kind = KIND_NAVY;
      else continue;
      const cx = (jx / W) * 121 - 1;
      const cy = (jy / H) * 102 - 1;
      // white raster pixels inside the navy disc are the old "+": dropped, the LEDs draw a sharper one
      if (kind === KIND_WHITE && Math.hypot(cx - 100, cy - 50) < 14.5) continue;
      pts.push({ x: (cx - 50) / 50, y: -(cy - 50) / 50, kind });
    }
  }
  return pts;
}

/** LEDs along the two bars of the "+" (centre 100,50 in SVG space; half-extent 8; two rows per bar). */
function plusLeds(spacing: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const cx = 100;
  const cy = 50;
  const row = 1.25; // half the bar thickness (~5) split in two rows
  for (let a = -8; a <= 8.001; a += spacing) {
    for (const o of [-row, row]) out.push({ x: cx + a, y: cy + o }); // horizontal bar
    if (Math.abs(a) > row + 1.1) for (const o of [-row, row]) out.push({ x: cx + o, y: cy + a }); // vertical bar, minus the crossing
  }
  return out.map((p) => ({ x: (p.x - 50) / 50, y: -(p.y - 50) / 50 }));
}

export async function mountPillLogo(canvas: HTMLCanvasElement, opts: PillLogoOptions = {}): Promise<PillLogoApi> {
  // still/poster exist only for scripts/render-hero-poster.mjs (dev server): they are compiled out of the production bundle
  const still = import.meta.env.DEV && !!opts.still;
  const poster = import.meta.env.DEV && !!opts.poster;
  const small = window.innerWidth < 768;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: poster });
  renderer.setPixelRatio(opts.dpr ?? Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);

  // studio light
  scene.add(new THREE.HemisphereLight(0xeafff4, 0x0a2a5e, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(-3, 4, 5);
  scene.add(key);
  const rimL = new THREE.DirectionalLight(0x39f0a6, 2.2);
  rimL.position.set(4, -2, -3);
  scene.add(rimL);
  const fill = new THREE.PointLight(0x9fd8ff, 8, 12, 2);
  fill.position.set(3, 2, 3);
  scene.add(fill);

  // phones: capsules 1.35x bigger and a coarser sampling step (same fill, fewer and more readable fragments)
  const k = small ? 1.35 : 1;
  const step = small ? 16.2 : 9.5;
  const pts = await sampleMark(step);
  const N = pts.length;

  // two-tone capsule geometry (vertex colours split at y=0; tinted per instance)
  const geo = new THREE.CapsuleGeometry(0.024 * k, 0.04 * k, 4, 10);
  const gp = geo.attributes.position;
  const vc: number[] = [];
  for (let k = 0; k < gp.count; k++) {
    const t = gp.getY(k) > 0 ? 1 : 0.72;
    vc.push(t, t, t);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3));
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.3 });
  const pills = new THREE.InstancedMesh(geo, mat, N);
  pills.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pills.frustumCulled = false;

  // LEDs of the "+": small spheres sitting on the navy disc
  const ledPts = plusLeds((step / 4) * 0.55);
  const NL = ledPts.length;
  const spacingWorld = ((step / 4) * 0.55) / 50;
  const ledR = spacingWorld * 0.45;
  const leds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), NL);
  leds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  leds.frustumCulled = false;

  const palette = [new THREE.Color(0x1dba80), new THREE.Color(0xf6fbf8), new THREE.Color(0x0e2f6b)];
  const zOf = [0, 0.08, 0.14];

  // structure-of-arrays state: target, position, velocity, rotation, spin, intro delay, wave distance
  const tx = new Float32Array(N);
  const ty = new Float32Array(N);
  const tz = new Float32Array(N);
  const px = new Float32Array(N);
  const py = new Float32Array(N);
  const pz = new Float32Array(N);
  const vx = new Float32Array(N);
  const vy = new Float32Array(N);
  const vz = new Float32Array(N);
  const rx = new Float32Array(N);
  const ry = new Float32Array(N);
  const rz = new Float32Array(N);
  const sx = new Float32Array(N);
  const sy = new Float32Array(N);
  const sz = new Float32Array(N);
  const delay = new Float32Array(N);
  const dist = new Float32Array(N);
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const p = pts[i];
    tx[i] = p.x;
    ty[i] = p.y;
    tz[i] = (Math.random() - 0.5) * 0.06 + zOf[p.kind];
    if (still) {
      px[i] = tx[i];
      py[i] = ty[i];
      pz[i] = tz[i];
    } else {
      const a = Math.random() * Math.PI * 2;
      const r = 3 + Math.random() * 3;
      px[i] = Math.cos(a) * r;
      py[i] = 4 + Math.random() * 4;
      pz[i] = (Math.random() - 0.5) * 6;
    }
    rx[i] = Math.random() * 0.5 - 0.25;
    ry[i] = Math.random() * 0.5 - 0.25;
    rz[i] = Math.random() * Math.PI;
    sx[i] = (Math.random() - 0.5) * 6;
    sy[i] = (Math.random() - 0.5) * 6;
    sz[i] = (Math.random() - 0.5) * 6;
    delay[i] = still ? 0 : 0.15 + (1 - (p.y + 1) / 2) * 0.35 + Math.random() * 0.55;
    dist[i] = Math.hypot(p.x - 1.0, p.y);
    col.copy(palette[p.kind]).offsetHSL(0, 0, (Math.random() - 0.5) * 0.06);
    pills.setColorAt(i, col);
  }
  const lx = new Float32Array(NL);
  const ly = new Float32Array(NL);
  const ld = new Float32Array(NL);
  for (let i = 0; i < NL; i++) {
    lx[i] = ledPts[i].x;
    ly[i] = ledPts[i].y;
    ld[i] = Math.hypot(ledPts[i].x - 1.0, ledPts[i].y);
    leds.setColorAt(i, col.setRGB(0, 0, 0));
  }

  const group = new THREE.Group();
  group.add(pills, leds);
  scene.add(group);

  // pointer in the plane of the mark (mouse only: no repulsion and no tilt on touch)
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(9, 9);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!still && !poster) {
    const onPointer = (e: PointerEvent) => {
      if (e.type === 'pointerleave') return void ndc.set(9, 9);
      if (e.pointerType !== 'mouse') return;
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      tilt.tx = ndc.x;
      tilt.ty = ndc.y;
    };
    const root = document.documentElement;
    root.addEventListener('pointermove', onPointer, { passive: true });
    root.addEventListener('pointerleave', onPointer);
  }

  // the mark always sits at the origin: the camera frustum is shifted so it lands on the poster's box
  const base = { x: poster ? SQUARE_OFFSET : 0, y: 0 };
  let scroll = 0;
  const api: PillLogoApi = {
    setScroll: (v) => {
      scroll = v;
      if (still) frame(5);
    },
  };

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    if (poster || !opts.anchor) {
      // poster render: logo centred, fixed desktop camera
      camera.fov = 30;
      camera.clearViewOffset();
    } else {
      // same maths as the CSS poster: the frame is as wide as the poster box and centred on it. Pixels per world unit
      // follow from the box width, the vertical field of view from the canvas height, and an off-axis frustum
      // (a pure translation of the image) puts the mark on the box centre.
      const a = opts.anchor.getBoundingClientRect();
      const pxPerUnit = a.width / FRAME_W;
      camera.fov = (2 * Math.atan(r.height / pxPerUnit / 2 / CAM_Z) * 180) / Math.PI;
      // the poster image is centred on the whole mark; the green square (origin) is SQUARE_OFFSET to its left
      const cx = a.left - r.left + a.width / 2 - (SQUARE_OFFSET / FRAME_W) * a.width;
      const cy = a.top - r.top + a.height / 2;
      camera.setViewOffset(r.width, r.height, r.width / 2 - cx, r.height / 2 - cy, r.width, r.height);
    }
    camera.updateProjectionMatrix();
    if (still) frame(5);
  }
  new ResizeObserver(resize).observe(canvas);

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);

  // scratch objects, reused every frame
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e2 = new THREE.Euler();
  const pos = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const ls = new THREE.Vector3();
  const ledC = new THREE.Color();
  const clock = new THREE.Clock();
  let t0 = -1;
  let firstDone = false;

  function frame(forceT?: number) {
    if (forceT === undefined && (!visible || document.hidden)) return;
    let T: number;
    let dt: number;
    if (forceT !== undefined) {
      T = forceT;
      dt = 0;
    } else {
      dt = Math.min(clock.getDelta(), 1 / 30);
      const t = clock.elapsedTime;
      if (t0 < 0) t0 = t;
      T = t - t0;
    }

    let hasHit = false;
    if (ndc.x < 5) {
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        group.worldToLocal(hit);
        hasHit = true;
      }
    }

    tilt.x += (tilt.tx - tilt.x) * 0.04;
    tilt.y += (tilt.ty - tilt.y) * 0.04;
    group.rotation.y = tilt.x * 0.28 + scroll * 0.6;
    group.rotation.x = -tilt.y * 0.18 + scroll * 0.25;
    // idle sway moves the mark, it never rotates it, so the square stays on the axis
    group.position.set(base.x - scroll * 0.4 + Math.sin(T * 0.5) * 0.01, base.y + scroll * 0.6 + Math.cos(T * 0.4) * 0.01, 0);

    const s = scroll * scroll;
    for (let i = 0; i < N; i++) {
      // target: formed mark + breathing wave + scroll scatter
      let gx = tx[i];
      let gy = ty[i];
      let gz = tz[i] + Math.sin(T * 1.6 - dist[i] * 3) * 0.025;
      if (scroll > 0) {
        gx += tx[i] * s * 2.2 + Math.sin(i) * s * 1.5;
        gy += ty[i] * s * 1.6 + s * (1.2 + (i % 7) * 0.2);
        gz += s * (2 + (i % 5) * 0.6);
      }
      if (still) {
        px[i] = gx;
        py[i] = gy;
        pz[i] = gz;
      } else if (T >= delay[i]) {
        const k = 38;
        const damp = 7.5;
        vx[i] += ((gx - px[i]) * k - vx[i] * damp) * dt;
        vy[i] += ((gy - py[i]) * k - vy[i] * damp) * dt;
        vz[i] += ((gz - pz[i]) * k - vz[i] * damp) * dt;
        if (hasHit) {
          const dx = px[i] - hit.x;
          const dy = py[i] - hit.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 0.16) {
            const f = (0.16 - d2) * 55;
            vx[i] += dx * f * dt;
            vy[i] += dy * f * dt;
            vz[i] += f * 0.35 * dt;
          }
        }
        px[i] += vx[i] * dt;
        py[i] += vy[i] * dt;
        pz[i] += vz[i] * dt;
        // spin settles as the capsule lands
        const settle = Math.min(1, Math.max(0, (T - delay[i]) / 1.4));
        const decay = 1 - dt * 2.2;
        sx[i] *= decay;
        sy[i] *= decay;
        sz[i] *= decay;
        rx[i] += sx[i] * dt;
        ry[i] += sy[i] * dt;
        rz[i] += sz[i] * dt * 0.4;
        rx[i] *= 1 - settle * dt * 3;
        ry[i] *= 1 - settle * dt * 3;
      }
      e2.set(rx[i], ry[i], rz[i]);
      q.setFromEuler(e2);
      pos.set(px[i], py[i], pz[i]);
      m.compose(pos, q, one);
      pills.setMatrixAt(i, m);
    }

    // LEDs of the "+": switch on after the mark has formed, then pulse in a wave
    q.identity();
    for (let i = 0; i < NL; i++) {
      const on = Math.min(1, Math.max(0, (T - 2.1 - ld[i] * 0.4) * 3));
      const b = on * (0.7 + 0.3 * Math.sin(T * 2.6 - ld[i] * 6));
      ledC.setRGB(0.05 + 0.18 * b, 0.12 + 0.85 * b, 0.25 + 0.4 * b);
      let gx = lx[i];
      let gy = ly[i];
      let gz = 0.17;
      if (scroll > 0) {
        gx += lx[i] * s * 2.2 + Math.sin(i) * s * 1.5;
        gy += ly[i] * s * 1.6 + s * (1.2 + (i % 7) * 0.2);
        gz += s * (2 + (i % 5) * 0.6);
      }
      pos.set(gx, gy, gz);
      const r = ledR * on;
      ls.set(r, r, r);
      m.compose(pos, q, ls);
      leds.setMatrixAt(i, m);
      leds.setColorAt(i, ledC);
    }

    pills.instanceMatrix.needsUpdate = true;
    leds.instanceMatrix.needsUpdate = true;
    if (leds.instanceColor) leds.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
    if (!firstDone) {
      firstDone = true;
      opts.onFirstFrame?.();
    }
  }

  resize();
  if (still) frame(5);
  else renderer.setAnimationLoop(() => frame());
  return api;
}
