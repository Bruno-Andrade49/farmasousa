import * as THREE from 'three';

/**
 * Procedural pharmacy LED sign: a 13x13 dot-matrix cross on a rounded, bevelled box,
 * with two-tone capsules and pills floating around it. Everything is built in code.
 * With reduced motion it renders a single still frame.
 */
export function mountLedSign(canvas: HTMLCanvasElement, reduced: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 0, 6.4);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfeee0, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(2.5, 3, 4);
  scene.add(key);
  const greenGlow = new THREE.PointLight(0x39f0a6, 6, 4, 2);
  greenGlow.position.set(0, 0, 0.8);
  scene.add(greenGlow);

  const rig = new THREE.Group();
  scene.add(rig);

  /* --- sign body: rounded, bevelled box --- */
  const W = 1.7;
  const R = 0.2;
  const h = W / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-h + R, -h);
  shape.lineTo(h - R, -h);
  shape.quadraticCurveTo(h, -h, h, -h + R);
  shape.lineTo(h, h - R);
  shape.quadraticCurveTo(h, h, h - R, h);
  shape.lineTo(-h + R, h);
  shape.quadraticCurveTo(-h, h, -h, h - R);
  shape.lineTo(-h, -h + R);
  shape.quadraticCurveTo(-h, -h, -h + R, -h);
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: 6, curveSegments: 16 }),
    new THREE.MeshStandardMaterial({ color: 0x0c1d3d, roughness: 0.42, metalness: 0.25 }),
  );
  body.position.z = -0.27;
  rig.add(body);

  /* --- LEDs --- */
  const N = 13;
  const step = 0.112;
  const leds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.038, 14, 10), new THREE.MeshBasicMaterial({ toneMapped: false }), N * N);
  const on: boolean[] = [];
  const dist: number[] = [];
  const m = new THREE.Matrix4();
  let i = 0;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      m.makeTranslation((x - 6) * step, (y - 6) * step, 0.02);
      leds.setMatrixAt(i, m);
      on[i] = (x >= 4 && x <= 8) || (y >= 4 && y <= 8);
      dist[i] = Math.hypot(x - 6, y - 6);
      i++;
    }
  }
  rig.add(leds);
  const cOn = new THREE.Color();
  const cOff = new THREE.Color(0x1a2f55);

  /* --- additive glow sprite --- */
  const g = document.createElement('canvas');
  g.width = g.height = 256;
  const gx = g.getContext('2d')!;
  const grd = gx.createRadialGradient(128, 128, 10, 128, 128, 128);
  grd.addColorStop(0, 'rgba(57,240,166,.55)');
  grd.addColorStop(1, 'rgba(57,240,166,0)');
  gx.fillStyle = grd;
  gx.fillRect(0, 0, 256, 256);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(g), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  glow.position.z = 0.05;
  rig.add(glow);

  /* --- capsules (two-tone via vertex colours) and pills --- */
  const capGeo = new THREE.CapsuleGeometry(0.11, 0.26, 10, 20);
  const pos = capGeo.attributes.position;
  const cols: number[] = [];
  const ca = new THREE.Color(0x1dba80);
  const cb = new THREE.Color(0xffffff);
  for (let k = 0; k < pos.count; k++) {
    const c = pos.getY(k) > 0 ? ca : cb;
    cols.push(c.r, c.g, c.b);
  }
  capGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const capMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
  const pillMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f7f6, roughness: 0.5, clearcoat: 0.4 });
  const pillGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.07, 28);
  const floaters = [
    { mesh: new THREE.Mesh(capGeo, capMat), p: [-1.35, 0.75, 0.35], r: [0.6, 0.2, 0.9], s: 1, phase: 0 },
    { mesh: new THREE.Mesh(capGeo, capMat), p: [1.3, -0.85, 0.5], r: [0.2, 0.8, -0.6], s: 0.85, phase: 0 },
    { mesh: new THREE.Mesh(pillGeo, pillMat), p: [1.25, 0.9, 0.2], r: [1.1, 0.3, 0.2], s: 1, phase: 0 },
    { mesh: new THREE.Mesh(capGeo, capMat), p: [-1.2, -0.95, 0.15], r: [-0.4, 0.1, 1.7], s: 0.7, phase: 0 },
    { mesh: new THREE.Mesh(pillGeo, pillMat), p: [-0.15, 1.25, -0.2], r: [0.4, 0, 0.6], s: 0.75, phase: 0 },
  ];
  floaters.forEach((f, k) => {
    f.mesh.scale.setScalar(f.s);
    f.phase = k * 1.7;
    scene.add(f.mesh);
  });

  /* --- pointer tilt (a single listener) --- */
  const target = { x: 0, y: 0 };
  const cur = { x: 0, y: 0 };
  if (!reduced) {
    window.addEventListener(
      'pointermove',
      (e) => {
        target.x = (e.clientX / window.innerWidth - 0.5) * 2;
        target.y = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true },
    );
  }

  const frame = (t: number) => {
    cur.x += (target.x - cur.x) * 0.05;
    cur.y += (target.y - cur.y) * 0.05;
    rig.rotation.y = -0.32 + cur.x * 0.35 + Math.sin(t * 0.6) * 0.05;
    rig.rotation.x = 0.08 + cur.y * 0.22;
    rig.position.y = Math.sin(t * 0.9) * 0.05;
    for (let k = 0; k < N * N; k++) {
      if (on[k]) {
        const b = 0.62 + 0.38 * Math.sin(t * 2.4 - dist[k] * 0.85);
        cOn.setRGB(0.22 * b, 0.95 * b, 0.65 * b);
        leds.setColorAt(k, cOn);
      } else {
        leds.setColorAt(k, cOff);
      }
    }
    if (leds.instanceColor) leds.instanceColor.needsUpdate = true;
    greenGlow.intensity = 5 + Math.sin(t * 2.4) * 1.2;
    floaters.forEach((f) => {
      f.mesh.position.set(f.p[0] + cur.x * 0.12, f.p[1] + Math.sin(t * 0.8 + f.phase) * 0.08 - cur.y * 0.08, f.p[2]);
      f.mesh.rotation.set(f.r[0] + t * 0.25, f.r[1] + t * 0.18, f.r[2]);
    });
    renderer.render(scene, camera);
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    if (reduced) frame(1.2);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  if (reduced) {
    frame(1.2); // one still frame
    return;
  }

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible || document.hidden) return;
    frame(clock.getElapsedTime());
  });
}
