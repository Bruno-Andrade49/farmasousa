import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clearPropCache, createCapsule, createCross, createFsLogoModel, createTablet } from './createFsLogoModel';

/** Deterministic PRNG so the prop layout is identical on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Prop {
  obj: THREE.Object3D;
  base: THREE.Vector3;
  spin: THREE.Vector3;
  phase: number;
  amp: number;
}

export interface HeroScene {
  /** 0..1 entrance progress (driven by GSAP). */
  intro: { value: number };
  /** 0..1 scroll progress through the hero (driven by ScrollTrigger scrub). */
  scroll: { value: number };
  dispose(): void;
  renderOnce(): void;
}

export function createHeroScene(
  canvas: HTMLCanvasElement,
  reducedMotion: boolean,
  state?: { intro: { value: number }; scroll: { value: number } },
): HeroScene {
  const isCompact = window.innerWidth <= 640;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isCompact, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCompact ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  let pmrem: THREE.PMREMGenerator | null = null;
  let envTarget: THREE.WebGLRenderTarget | null = null;
  if (!isCompact) {
    pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    envTarget = pmrem.fromScene(room, 0.04);
    room.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.45;
  }

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  scene.add(new THREE.HemisphereLight('#e8fff1', '#0A2A5E', isCompact ? 0.85 : 0.35));
  const key = new THREE.DirectionalLight('#ffffff', isCompact ? 1.9 : 1.6);
  key.position.set(3, 4, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#9fe9c8', isCompact ? 1.4 : 1.2);
  rim.position.set(-5, 2, -4);
  scene.add(rim);
  if (isCompact) {
    const fill = new THREE.DirectionalLight('#ffffff', 0.65);
    fill.position.set(-3, -2, 5);
    scene.add(fill);
  }

  const stage = new THREE.Group();
  scene.add(stage);

  const logo = createFsLogoModel();
  logo.scale.setScalar(1.15);
  stage.add(logo);

  // Supporting props orbit the hero element (secondary motion layer)
  const rand = mulberry32(237); // FarmaSousa street number as seed
  const props: Prop[] = [];
  const palette = ['#1DBA80', '#0A2A5E', '#1DBA80', '#D7262E'];
  const kinds = 7;
  for (let i = 0; i < kinds; i++) {
    let obj: THREE.Object3D;
    if (i % 3 === 0) obj = createCapsule(palette[i % palette.length]);
    else if (i % 3 === 1) obj = createTablet(i % 2 ? '#ffffff' : '#e6f7ec');
    else obj = createCross(i % 4 === 2 ? '#1DBA80' : '#ffffff');
    const ang = (i / kinds) * Math.PI * 2 + rand() * 0.4;
    const radius = 2.05 + rand() * 0.8;
    const base = new THREE.Vector3(Math.cos(ang) * radius * 1.0, Math.sin(ang) * radius * 0.78, -0.8 + rand() * 1.8);
    obj.position.copy(base);
    obj.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    const s = 0.7 + rand() * 0.5;
    obj.scale.setScalar(s);
    obj.userData.baseScale = s;
    stage.add(obj);
    props.push({
      obj,
      base,
      spin: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.6),
      phase: rand() * Math.PI * 2,
      amp: 0.08 + rand() * 0.12,
    });
  }

  // soft contact shadow
  const shadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(10,42,94,0.28)');
    g.addColorStop(1, 'rgba(10,42,94,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.9),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadow.position.set(0, -2.05, -0.5);
  stage.add(shadow);

  const intro = state?.intro ?? { value: reducedMotion ? 1 : 0 };
  const scroll = state?.scroll ?? { value: 0 };

  // pointer with damping (spring-like follow, never instant)
  const pointer = new THREE.Vector2();
  const smooth = new THREE.Vector2();
  const onPointer = (e: PointerEvent) => {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  };
  if (!reducedMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', onPointer, { passive: true });
  }

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the composition framed on narrow screens
    // (wide strip on phones: come closer so the mark stays the hero of the strip)
    const aspect = w / h;
    camera.position.z = aspect < 0.9 ? 12 : aspect > 1.35 ? 9.2 : 10.5;
    camera.updateProjectionMatrix();
    // setSize clears the drawing buffer; with no loop running we must redraw
    if (reducedMotion) renderer.render(scene, camera);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const clock = new THREE.Clock();
  let visible = true;
  let raf = 0;

  const update = (t: number, dt: number) => {
    const k = 1 - Math.exp(-dt * 4); // frame-rate independent damping
    smooth.lerp(pointer, k);

    const p = intro.value;
    const s = scroll.value;
    const ease = 1 - Math.pow(1 - p, 3);

    logo.rotation.y = -0.9 * (1 - ease) + smooth.x * 0.35 + Math.sin(t * 0.6) * 0.12 + s * Math.PI * 0.9;
    logo.rotation.x = -smooth.y * 0.25 + Math.sin(t * 0.8) * 0.04 - s * 0.3;
    logo.position.y = Math.sin(t * 1.1) * 0.08 - s * 0.6;
    logo.scale.setScalar(1.15 * (0.82 + 0.18 * ease) * (1 - s * 0.15));

    for (let i = 0; i < props.length; i++) {
      const pr = props[i];
      const local = Math.min(1, Math.max(0, p * 1.6 - i * 0.05)); // staggered pop-in
      const e = 1 - Math.pow(1 - local, 3);
      const spread = 1 + s * 0.6;
      pr.obj.position.set(
        pr.base.x * spread * (0.6 + 0.4 * e),
        pr.base.y * spread * (0.6 + 0.4 * e) + Math.sin(t * 1.3 + pr.phase) * pr.amp,
        pr.base.z,
      );
      pr.obj.rotation.x += pr.spin.x * dt;
      pr.obj.rotation.y += pr.spin.y * dt;
      pr.obj.rotation.z += pr.spin.z * dt;
      pr.obj.scale.setScalar(pr.obj.userData.baseScale * (0.85 + 0.15 * e));
      pr.obj.visible = e > 0.01;
    }
    stage.position.x = smooth.x * 0.15;
    stage.position.y = smooth.y * 0.1;
    (shadow.material as THREE.MeshBasicMaterial).opacity = 0.9 - Math.sin(t * 1.1) * 0.1 - s * 0.5;
  };

  const loop = () => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    update(clock.elapsedTime, dt);
    renderer.render(scene, camera);
  };
  // rAF runs only while the canvas is on screen and the tab is visible
  const sync = () => {
    const shouldRun = !reducedMotion && visible && !document.hidden;
    if (shouldRun && !raf) {
      clock.getDelta();
      loop();
    } else if (!shouldRun && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  io.observe(canvas);
  document.addEventListener('visibilitychange', sync);

  if (reducedMotion) {
    update(0.6, 0);
    renderer.render(scene, camera);
  } else {
    sync();
  }

  return {
    intro,
    scroll,
    renderOnce() {
      update(clock.elapsedTime || 0.6, 0);
      renderer.render(scene, camera);
    },
    dispose() {
      cancelAnimationFrame(raf);
      raf = 0;
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pointermove', onPointer);
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        geometries.add(m.geometry);
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((mat) => materials.add(mat));
      });
      geometries.forEach((g) => g.dispose());
      materials.forEach((mat) => mat.dispose());
      clearPropCache();
      shadowTex.dispose();
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.dispose();
    },
  };
}
