// Dev-only page logic for scripts/render-3d.html: builds one of the procedural FarmaSousa objects and renders it once
// on a transparent canvas. Driven by scripts/render-3d-assets.mjs (query: ?obj=<name>&w=<px>&h=<px>).
// Same "clay" look as the live hero scene (src/scene/clay.ts): physical material with clearcoat + RoomEnvironment.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clayMaterial, createStage } from '/src/scene/clay.ts';
import { mountCapsule } from '/src/scene/capsule.ts';

const C = {
  white: 0xf6f8f7,
  green: 0x0f9f68,
  greenMid: 0x0a8556,
  greenDeep: 0x0b6b47,
  navy: 0x10213f,
  red: 0xd9261c,
  amber: 0xb9600b,
  gold: 0xffcf5c,
};
const mat = (color, extra) => clayMaterial(color, { sheen: 0.1, ...extra });

/* ---------- geometry helpers ---------- */
/** Polygon with every corner (convex or concave) rounded with radius r. */
function roundedShape(pts, r) {
  const s = new THREE.Shape();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const v1 = new THREE.Vector2().subVectors(p0, p1);
    const v2 = new THREE.Vector2().subVectors(p2, p1);
    const rr = Math.min(r, v1.length() / 2, v2.length() / 2);
    const a = p1.clone().addScaledVector(v1.normalize(), rr);
    const b = p1.clone().addScaledVector(v2.normalize(), rr);
    if (i === 0) s.moveTo(a.x, a.y);
    else s.lineTo(a.x, a.y);
    s.quadraticCurveTo(p1.x, p1.y, b.x, b.y);
  }
  s.closePath();
  return s;
}
const V = (x, y) => new THREE.Vector2(x, y);
const plusPoints = (arm = 1, ext = 1.5) => {
  const a = arm / 2;
  return [V(-a, -ext), V(a, -ext), V(a, -a), V(ext, -a), V(ext, a), V(a, a), V(a, ext), V(-a, ext), V(-a, a), V(-ext, a), V(-ext, -a), V(-a, -a)];
};
function extrude(shape, depth, bevel, material, curveSegments = 24) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 10, curveSegments });
  g.center();
  return new THREE.Mesh(g, material);
}
const roundedBox = (w, h, d, r, material) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 6, r), material);
const plusMesh = (scale, depth, bevel, material) => extrude(roundedShape(plusPoints(1, 1.5), 0.3), depth / scale, bevel / scale, material);

/* ---------- objects (each returns a posed group) ---------- */
function tablet() {
  const g = new THREE.Group();
  const R = 1.15;
  const t = 0.27;
  const e = 0.2;
  const prof = [V(0, -t), V(R - e, -t)];
  // rounded rim: bottom arc, then top arc (centres at y = -/+ (t - e))
  for (let i = 1; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    prof.push(V(R - e + e * Math.cos(a), -(t - e) + e * Math.sin(a)));
  }
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    prof.push(V(R - e + e * Math.cos(a), t - e + e * Math.sin(a)));
  }
  prof.push(V(0, t));
  const disc = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), mat(C.white, { roughness: 0.4 }));
  g.add(disc);
  // score line: a shallow ridge flanked by two highlights reads as a groove
  const groove = roundedBox(2 * (R - e) * 0.98, 0.034, 0.09, 0.012, mat(0x9fada6, { roughness: 0.7, clearcoat: 0.2 }));
  groove.position.y = t + 0.004;
  g.add(groove);
  g.rotation.set(0.9, 0.3, 0.45);
  return g;
}

function bottle() {
  const g = new THREE.Group();
  const body = [V(0, -1), V(0.62, -1)];
  for (let i = 1; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    body.push(V(0.62 + 0.22 * Math.cos(a), -0.78 + 0.22 * Math.sin(a)));
  }
  body.push(V(0.84, 0.72));
  for (let i = 1; i <= 8; i++) {
    const u = i / 8;
    const x = (1 - u) * (1 - u) * 0.84 + 2 * u * (1 - u) * 0.84 + u * u * 0.4;
    const y = (1 - u) * (1 - u) * 0.72 + 2 * u * (1 - u) * 1.22 + u * u * 1.42;
    body.push(V(x, y));
  }
  body.push(V(0.4, 1.62), V(0.5, 1.64), V(0.5, 1.72), V(0, 1.72));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(body, 96), mat(C.amber, { roughness: 0.14, sheen: 0.1 })));
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(0.855, 0.855, 1.1, 96, 1, true, -Math.PI * 0.62, Math.PI * 1.24),
    mat(C.greenMid, { roughness: 0.4, side: THREE.DoubleSide }),
  );
  label.position.y = -0.18;
  g.add(label);
  const cap = [V(0, 1.58), V(0.5, 1.58), V(0.56, 1.64), V(0.56, 2.1), V(0.5, 2.18), V(0, 2.18)];
  const capMesh = new THREE.Mesh(new THREE.LatheGeometry(cap, 96), mat(C.white, { roughness: 0.38 }));
  g.add(capMesh);
  for (const y of [1.8, 1.96]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.565, 0.02, 12, 96), mat(0xdfe5e2, { roughness: 0.5 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
  }
  g.position.y = -0.5;
  const wrap = new THREE.Group();
  wrap.add(g);
  wrap.rotation.set(0.12, -0.7, 0.2);
  return wrap;
}

function cross() {
  const g = new THREE.Group();
  const m = extrude(roundedShape(plusPoints(1, 1.5), 0.32), 0.5, 0.14, mat(C.green, { roughness: 0.28 }));
  g.add(m);
  g.rotation.set(0.28, -0.55, -0.12);
  return g;
}

function scooterBox() {
  const g = new THREE.Group();
  const body = roundedBox(2.0, 1.5, 1.6, 0.16, mat(C.white, { roughness: 0.4 }));
  g.add(body);
  const lid = roundedBox(2.12, 0.36, 1.72, 0.12, mat(C.green, { roughness: 0.3 }));
  lid.position.y = 0.93;
  g.add(lid);
  const strap = roundedBox(0.28, 0.4, 1.76, 0.06, mat(C.greenMid, { roughness: 0.3 }));
  strap.position.set(0.55, 0.93, 0);
  g.add(strap);
  const plus = plusMesh(1, 0.04, 0.03, mat(C.greenMid, { roughness: 0.3 }));
  plus.scale.setScalar(0.3);
  plus.position.set(-0.2, -0.12, 0.84);
  g.add(plus);
  g.position.y = -0.2;
  const wrap = new THREE.Group();
  wrap.add(g);
  wrap.rotation.set(0.22, -0.62, 0.03);
  return wrap;
}

function icChat() {
  const g = new THREE.Group();
  const pts = [V(-1.05, 0.75), V(1.05, 0.75), V(1.05, -0.75), V(-0.1, -0.75), V(-0.78, -1.3), V(-0.62, -0.75), V(-1.05, -0.75)];
  g.add(extrude(roundedShape(pts, 0.24), 0.3, 0.12, mat(C.green)));
  const plus = plusMesh(1, 0.05, 0.03, mat(0xffffff, { sheen: 0 }));
  plus.scale.setScalar(0.3);
  plus.position.set(0, 0.04, 0.3);
  g.add(plus);
  g.position.y = 0.1;
  const w = new THREE.Group();
  w.add(g);
  w.rotation.set(0.12, -0.35, 0.05);
  return w;
}

function icClock() {
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.34, 64), mat(C.white, { roughness: 0.4 }));
  face.rotation.x = Math.PI / 2;
  g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.15, 24, 96), mat(C.green));
  g.add(rim);
  const minute = roundedBox(0.12, 0.72, 0.08, 0.04, mat(C.navy));
  minute.position.set(0, 0.34, 0.22);
  const hour = roundedBox(0.13, 0.5, 0.08, 0.04, mat(C.navy));
  hour.rotation.z = -1.1;
  hour.position.set(0.2, 0.08, 0.2);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), mat(C.greenDeep));
  pin.position.z = 0.25;
  g.add(minute, hour, pin);
  for (let i = 0; i < 4; i++) {
    const tick = roundedBox(0.07, 0.17, 0.05, 0.02, mat(0xb9c4bf));
    const a = (i * Math.PI) / 2;
    tick.position.set(Math.sin(a) * 0.76, Math.cos(a) * 0.76, 0.2);
    tick.rotation.z = -a;
    g.add(tick);
  }
  g.rotation.set(0.15, -0.45, 0.1);
  return g;
}

function icCard() {
  const g = new THREE.Group();
  g.add(roundedBox(2.3, 1.45, 0.14, 0.12, mat(C.green)));
  const stripe = roundedBox(2.3, 0.3, 0.04, 0.01, mat(C.navy));
  stripe.position.set(0, 0.34, 0.08);
  const chip = roundedBox(0.44, 0.32, 0.04, 0.06, mat(C.gold, { roughness: 0.3 }));
  chip.position.set(-0.7, -0.22, 0.08);
  const line = roundedBox(0.9, 0.09, 0.03, 0.04, mat(0xffffff, { sheen: 0 }));
  line.position.set(0.45, -0.4, 0.08);
  g.add(stripe, chip, line);
  g.rotation.set(-0.35, 0.55, 0.22);
  return g;
}

function icTruck() {
  const g = new THREE.Group();
  const cargo = roundedBox(1.8, 1.3, 1.3, 0.14, mat(C.white, { roughness: 0.4 }));
  cargo.position.set(-0.35, 0.15, 0);
  const cab = roundedBox(0.85, 0.9, 1.3, 0.14, mat(C.green));
  cab.position.set(0.95, -0.05, 0);
  g.add(cargo, cab);
  const win = roundedBox(0.4, 0.34, 1.34, 0.05, mat(C.navy, { roughness: 0.2 }));
  win.position.set(1.1, 0.14, 0);
  g.add(win);
  for (const [x, z] of [
    [-0.7, 0.68],
    [-0.7, -0.68],
    [0.95, 0.68],
    [0.95, -0.68],
  ]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 32), mat(C.navy, { roughness: 0.5 }));
    w.rotation.x = Math.PI / 2;
    w.position.set(x, -0.52, z);
    g.add(w);
  }
  for (const z of [0.66, -0.66]) {
    const plus = plusMesh(1, 0.03, 0.025, mat(C.greenMid, { roughness: 0.3 }));
    plus.scale.setScalar(0.22);
    plus.position.set(-0.35, 0.2, z);
    g.add(plus);
  }
  g.rotation.set(0.18, -0.62, 0);
  return g;
}

function icPin() {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.88, 64, 48), mat(C.red));
  head.position.y = 0.35;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.45, 64), mat(C.red));
  tip.rotation.x = Math.PI;
  tip.position.y = -0.55;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 24), mat(0xffffff, { sheen: 0 }));
  dot.position.set(0, 0.35, 0.62);
  dot.scale.z = 0.45;
  g.add(head, tip, dot);
  g.position.y = 0.2;
  const w = new THREE.Group();
  w.add(g);
  w.rotation.set(0.1, -0.4, 0.1);
  return w;
}

function icPhone() {
  const g = new THREE.Group();
  // classic handset: an arch with a speaker pad at each end, rolled 40 degrees
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.0, -0.25, 0),
    new THREE.Vector3(-0.8, 0.22, 0),
    new THREE.Vector3(-0.35, 0.46, 0),
    new THREE.Vector3(0.35, 0.46, 0),
    new THREE.Vector3(0.8, 0.22, 0),
    new THREE.Vector3(1.0, -0.25, 0),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.22, 24, false), mat(C.green)));
  for (const s of [-1, 1]) {
    const pad = roundedBox(0.8, 0.62, 0.6, 0.22, mat(C.green));
    pad.position.set(s * 0.98, -0.5, 0);
    pad.rotation.z = s * 0.25;
    g.add(pad);
  }
  g.position.y = 0.05;
  const w = new THREE.Group();
  w.add(g);
  w.rotation.set(0.15, -0.25, 0.7);
  return w;
}

function icPill() {
  const g = new THREE.Group();
  const half = (color, dir) => {
    const h = new THREE.Group();
    const m = mat(color);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.62, 48), m);
    cyl.position.y = dir * 0.31;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), m);
    cap.position.y = dir * 0.62;
    if (dir < 0) cap.rotation.x = Math.PI;
    h.add(cyl, cap);
    return h;
  };
  g.add(half(0xf6f8f7, 1), half(C.green, -1));
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.555, 0.012, 12, 64), mat(0xb9c4bf));
  seam.rotation.x = Math.PI / 2;
  g.add(seam);
  g.rotation.set(0.2, -0.3, 0.75);
  return g;
}

const OBJECTS = { 'ic-pill': icPill, tablet, bottle, cross, 'scooter-box': scooterBox, 'ic-chat': icChat, 'ic-clock': icClock, 'ic-card': icCard, 'ic-truck': icTruck, 'ic-pin': icPin, 'ic-phone': icPhone };
const SHADOW = new Set(['tablet', 'bottle', 'cross', 'scooter-box']);
const ELEV = { tablet: 0.1, bottle: 0.12, cross: 0.1, 'scooter-box': 0.16 };
const FILL = { tablet: 0.9, bottle: 0.88, cross: 0.86, 'scooter-box': 0.88 };

/** Soft contact/ground shadow: a blurred dark ellipse lying under the object. */
function softShadow(w, d) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(8,16,30,0.55)');
  gr.addColorStop(0.5, 'rgba(8,16,30,0.22)');
  gr.addColorStop(1, 'rgba(8,16,30,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** Moves the camera back until every vertex fits in `fill` of the frame (tight fit, perspective-aware). */
function fitCamera(camera, root, elev, fill) {
  root.updateMatrixWorld(true);
  const pts = [];
  const v = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pts.push(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).clone());
  });
  const box = new THREE.Box3().setFromPoints(pts);
  const c = box.getCenter(new THREE.Vector3());
  const dir = new THREE.Vector3(0, Math.sin(elev), Math.cos(elev));
  let d = 20;
  for (let k = 0; k < 14; k++) {
    camera.position.copy(c).addScaledVector(dir, d);
    camera.lookAt(c);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    let m = 0;
    for (const p of pts) {
      const n = p.clone().project(camera);
      m = Math.max(m, Math.abs(n.x), Math.abs(n.y));
    }
    d *= Math.pow(m / fill, 0.9);
  }
}

/* ---------- main ---------- */
const q = new URLSearchParams(location.search);
const name = q.get('obj');
const W = Number(q.get('w') || 1000);
const H = Number(q.get('h') || W);
const canvas = document.getElementById('c');
canvas.style.width = `${W}px`;
canvas.style.height = `${H}px`;

const CAPSULES = {
  'hero-capsule': {},
  'capsule-red': { a: 0xffffff, b: 0xf0402f, tilt: 0.5, pellets: 18, spread: 0.8, z: 9.2, y: 0, seed: 11 },
};

function gpuName(c) {
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
  return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown';
}

if (CAPSULES[name]) {
  mountCapsule(canvas, { ...CAPSULES[name], still: true, dpr: 1, interactive: false, preserve: true, onFirstFrame: () => requestAnimationFrame(() => (window.__ready = true)) });
  window.__gpu = gpuName(document.createElement('canvas'));
} else if (OBJECTS[name]) {
  const { renderer, scene, camera } = createStage(canvas, { dpr: 1, preserve: true, exposure: q.get('exp') ? Number(q.get('exp')) : 1, envIntensity: q.get('env') ? Number(q.get('env')) : 0.7 });
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  const obj = OBJECTS[name]();
  scene.add(obj);
  const elev = ELEV[name] ?? 0.12;
  if (SHADOW.has(name)) {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const sz = box.getSize(new THREE.Vector3());
    const ctr = box.getCenter(new THREE.Vector3());
    const sh = softShadow(Math.max(sz.x, sz.z) * 1.05, Math.max(sz.x, sz.z) * 0.5);
    sh.position.set(ctr.x, box.min.y - sz.y * 0.16, ctr.z);
    scene.add(sh);
  }
  fitCamera(camera, scene, elev, FILL[name] ?? 0.84);
  renderer.render(scene, camera);
  window.__gpu = gpuName(document.createElement('canvas'));
  requestAnimationFrame(() => (window.__ready = true));
} else {
  window.__error = `unknown object: ${name}`;
}
