import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* Glossy "clay" opening capsule with spilling pellets (procedural, code-only). */
export function mountCapsule(canvas, o = {}) {
  const cfg = { a: 0xf4f6f5, b: 0x1dba80, pellets: 26, tilt: -0.55, spread: 1, bg: null, ...o };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 9);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 5, 6); scene.add(key);

  const R = 0.62, L = 1.1;
  const half = (color, flip) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18, sheen: 0.4, sheenColor: new THREE.Color(0xffffff) });
    const inner = new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, side: THREE.BackSide });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 64, 1, true), mat);
    const cylIn = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.985, R * 0.985, L, 64, 1, true), inner);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    cap.position.y = L / 2;
    const lip = new THREE.Mesh(new THREE.TorusGeometry(R * 0.993, 0.012, 12, 64), mat);
    lip.rotation.x = Math.PI / 2; lip.position.y = -L / 2;
    g.add(cyl, cylIn, cap, lip);
    if (flip) g.rotation.z = Math.PI;
    const wrap = new THREE.Group(); wrap.add(g); return wrap;
  };
  const rig = new THREE.Group(); scene.add(rig);
  const A = half(cfg.a, false), B = half(cfg.b, true);
  rig.add(A, B);
  rig.rotation.z = cfg.tilt;

  const pelletMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 0.6 });
  const pGeo = new THREE.SphereGeometry(0.11, 24, 16);
  const pellets = [];
  for (let i = 0; i < cfg.pellets; i++) {
    const m = new THREE.Mesh(pGeo, pelletMat);
    const s = 0.7 + Math.random() * 0.6; m.scale.setScalar(s);
    rig.add(m);
    pellets.push({ m, t: Math.random(), x: (Math.random() - 0.5) * 0.9, z: (Math.random() - 0.5) * 0.9, sp: 0.6 + Math.random() * 0.8, ph: Math.random() * 6.28 });
  }

  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; target.x = e.clientX / innerWidth - 0.5; target.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  let scroll = 0;
  function resize() { const r = canvas.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.position.z = camera.aspect < 0.8 ? 13 : (cfg.z || 11.5); camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();
  let vis = true; new IntersectionObserver(([e]) => (vis = e.isIntersecting)).observe(canvas);
  const clock = new THREE.Clock();
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  renderer.setAnimationLoop(() => {
    if (!vis || document.hidden) return;
    const t = clock.getElapsedTime();
    const open = ease((t - 0.3) / 1.4) * (0.55 + scroll * 0.9) * cfg.spread;
    A.position.y = 0.55 + open * 1.05; B.position.y = -0.55 - open * 1.05;
    A.rotation.z = open * 0.22; B.rotation.z = -open * 0.12;
    cur.x += (target.x - cur.x) * 0.05; cur.y += (target.y - cur.y) * 0.05;
    rig.rotation.y = cur.x * 0.6 + Math.sin(t * 0.5) * 0.08;
    rig.rotation.x = cur.y * 0.4;
    rig.position.y = (cfg.y ?? 0.35) + Math.sin(t * 0.8) * 0.06 - scroll * 0.8;
    const gap = Math.max(0, A.position.y - B.position.y - 1.1);
    pellets.forEach((p, i) => {
      const k = ((p.t + t * 0.08 * p.sp) % 1);
      const y = B.position.y + L * 0.2 + gap * (0.9 - k) + 0.05;
      const fan = 0.25 + k * 0.9;
      p.m.position.set(p.x * fan + Math.sin(t * p.sp + p.ph) * 0.04, y, p.z * fan);
      p.m.visible = open > 0.08;
    });
    renderer.render(scene, camera);
  });
  return { setScroll: (v) => (scroll = v) };
}
