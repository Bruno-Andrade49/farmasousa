import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RATIO, capsulePath, smooth } from './heroPath';

/**
 * Cápsula de vidro com microgrânulos (WebGL).
 * Metade verde brilhante + metade de vidro com transmissão real; os grânulos aparecem através do vidro.
 * Na rolagem ela faz o caminho de heroPath.ts: deita, cresce e rola para cima trazendo a seção seguinte.
 * O mouse inclina a peça.
 */
export interface HeroScene {
  setProgress: (p: number) => void;
  /** solta a cápsula: até aqui ela fica parada no primeiro quadro, igual ao pôster (public/3d/hero-pill-*) */
  wake: () => void;
  /** pausa o desenho (a cena monta durante a abertura e espera ela terminar sem disputar a GPU) */
  hold: (on: boolean) => void;
  /** mede de novo a âncora: durante a abertura o site estava em escala reduzida */
  relayout: () => void;
  dispose: () => void;
}

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function halfGeometry(r: number, len: number) {
  const pts: THREE.Vector2[] = [new THREE.Vector2(r * 0.985, 0), new THREE.Vector2(r, 0.02), new THREE.Vector2(r, len)];
  const n = 24;
  for (let i = 1; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(a) * r), len + Math.sin(a) * r));
  }
  return new THREE.LatheGeometry(pts, 96);
}

const BG_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }
`;
// gradiente vivo no estilo Unicorn: manchas verdes e de sol que respiram + sombra de contato sob a cápsula
const BG_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uCap;   // centro da cápsula em uv
uniform float uFade; // no fim o fundo vira o papel da página
uniform vec3 uShadow; // deslocamento, raio x, raio y (em alturas da tela)
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv;
  float ar = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * ar, uv.y);
  vec3 paper = vec3(0.965, 0.969, 0.957);
  vec3 col = paper;
  float t = uTime * 0.12;
  vec2 g1 = vec2(uCap.x * ar + 0.10 * sin(t * 1.3), uCap.y + 0.06 * cos(t));
  vec2 g2 = vec2((0.92 + 0.05 * sin(t * 0.9)) * ar, 0.9 + 0.04 * cos(t * 1.1));
  vec2 g3 = vec2((0.15 + 0.06 * cos(t * 0.7)) * ar, 0.18 + 0.05 * sin(t));
  float d1 = smoothstep(0.62, 0.0, distance(p, g1));
  float d2 = smoothstep(0.42, 0.0, distance(p, g2));
  float d3 = smoothstep(0.5, 0.0, distance(p, g3));
  col = mix(col, vec3(0.80, 0.95, 0.88), d1 * 0.75);
  col = mix(col, vec3(0.86, 0.9, 0.96), d2 * 0.55); // brilho frio, puxado para o navy do logo
  col = mix(col, vec3(0.88, 0.91, 0.96), d3 * 0.5);
  // sombra de contato suave
  vec2 sh = vec2((p.x - uCap.x * ar) / uShadow.y, (p.y - (uCap.y - uShadow.x)) / uShadow.z);
  float s = exp(-dot(sh, sh));
  col *= 1.0 - 0.10 * s;
  col = mix(col, paper, uFade);
  // grão fino
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.012;
  gl_FragColor = vec4(col, 1.0);
}
`;

export function mountHero(canvas: HTMLCanvasElement, opts: { phone: boolean; anchor?: HTMLElement | null; onReady?: () => void }): HeroScene {
  const { phone } = opts;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  let alive = true;
  /** espera, sem travar, os shaders pedidos ao driver ficarem prontos (KHR_parallel_shader_compile) */
  const programsReady = () =>
    new Promise<void>((done) => {
      const t0 = performance.now();
      const check = () => {
        // isReady() existe no three r158+, mas falta nos tipos
        const ready = renderer.info.programs?.every((p) => (p as unknown as { isReady?: () => boolean }).isReady?.() ?? true) ?? true;
        if (ready || performance.now() - t0 > 4000) done();
        else window.setTimeout(check, 16);
      };
      check();
    });

  // Reflexo do ambiente (PMREM da RoomEnvironment), montado depois de mountHero voltar. Os materiais
  // da sala e a caixa de fundo do PMREM são compilados em paralelo antes (num alvo HalfFloat, sem tone
  // mapping, como o PMREM desenha); senão a geração compila tudo de uma vez e trava a página.
  let envRT: THREE.WebGLRenderTarget | null = null;
  const envReady = (async () => {
    const room = new RoomEnvironment();
    const box = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false }));
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const toneMapping = renderer.toneMapping;
    room.add(box);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(rt);
    renderer.compile(room, new THREE.PerspectiveCamera(90, 1, 0.1, 100));
    renderer.setRenderTarget(null);
    renderer.toneMapping = toneMapping;
    room.remove(box);
    rt.dispose();
    await programsReady();
    if (alive) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(room, 0.035);
      scene.environment = envRT.texture;
      pmrem.dispose();
    }
    box.geometry.dispose();
    box.material.dispose();
    room.dispose();
  })();

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  // fundo em shader (também é o que o vidro refrata)
  const bgMat = new THREE.ShaderMaterial({
    vertexShader: BG_VERT,
    fragmentShader: BG_FRAG,
    uniforms: { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uCap: { value: new THREE.Vector2(0.7, 0.5) }, uFade: { value: 0 }, uShadow: { value: new THREE.Vector3(0.27, 0.32, 0.045) } },
    depthWrite: false,
    depthTest: false,
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  bg.frustumCulled = false;
  bg.renderOrder = -1;
  scene.add(bg);

  const key = new THREE.DirectionalLight(0xfff4e0, 1.6);
  key.position.set(4, 6, 5);
  const rim = new THREE.DirectionalLight(0xd6f2e5, 1.2);
  rim.position.set(-6, -2, -3);
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.35));

  // ---------- cápsula ----------
  const root = new THREE.Group(); // posição/escala na tela
  const rig = new THREE.Group(); // inclinação + mouse
  const spin = new THREE.Group(); // giro no próprio eixo
  scene.add(root);
  root.add(rig);
  rig.add(spin);

  const capMat = new THREE.MeshPhysicalMaterial({
    color: 0x27c58b,
    roughness: 0.22,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    sheen: 0.3,
    sheenColor: new THREE.Color(0xc8ffe8),
    side: THREE.DoubleSide,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.05,
    metalness: 0,
    transmission: 1,
    thickness: 0.45,
    ior: 1.42,
    attenuationColor: new THREE.Color(0xcff3e2),
    attenuationDistance: 3,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    specularIntensity: 1,
    envMapIntensity: 1.25,
    side: THREE.DoubleSide,
  });
  const lipMat = new THREE.MeshPhysicalMaterial({ color: 0x1fae79, roughness: 0.3, clearcoat: 0.6 });

  const R_CAP = 0.64;
  const R_BASE = 0.6;
  const cap = new THREE.Group();
  const capMesh = new THREE.Mesh(halfGeometry(R_CAP, 0.95), capMat);
  const capLip = new THREE.Mesh(new THREE.TorusGeometry(R_CAP * 0.99, 0.022, 12, 96), lipMat);
  capLip.rotation.x = Math.PI / 2;
  cap.add(capMesh, capLip);

  const base = new THREE.Group();
  const baseMesh = new THREE.Mesh(halfGeometry(R_BASE, 1.25), glassMat);
  base.add(baseMesh);
  base.rotation.x = Math.PI; // aponta para baixo

  const CAP_Y = -0.1;
  const BASE_Y = 0.35;
  cap.position.y = CAP_Y;
  base.position.y = BASE_Y;
  spin.add(cap, base);

  // ---------- grânulos ----------
  const N = phone ? 190 : 320;
  const rand = rng(11);
  const gGeo = new THREE.IcosahedronGeometry(0.065, 2);
  const gMat = new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  const grains = new THREE.InstancedMesh(gGeo, gMat, N);
  grains.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const palette = [
    [0xffffff, 0.52],
    [0xbdf0d9, 0.2],
    [0x27c58b, 0.16],
    [0x0e3e7c, 0.12], // navy do logo (era amarelo): harmoniza com o nome FarmaSousa
  ] as const;
  const col = new THREE.Color();
  type Grain = { p0: THREE.Vector3; s: number; ph: number; sp: number; rot: THREE.Euler };
  const data: Grain[] = [];
  // Espaço interno da metade de vidro: cilindro de BASE_Y até GLASS_END e meia esfera abaixo.
  // Cada grânulo só é aceito se ele inteiro (raio + balanço) couber, com folga, dentro da parede.
  const GLASS_END = BASE_Y - 1.25;
  const GRAIN_R = 0.065;
  const DRIFT = 0.03; // balanço máximo enquanto está dentro
  const fits = (r: number, y: number, size: number) => {
    const room = R_BASE - 0.035 - size - DRIFT * 1.2;
    if (y > BASE_Y - 0.16 - size) return false; // não encosta na boca do vidro
    if (y >= GLASS_END) return r <= room;
    return Math.hypot(r, y - GLASS_END) <= room;
  };
  for (let i = 0; i < N; i++) {
    const s = 0.65 + rand() * 0.75;
    const size = GRAIN_R * s;
    let y = 0;
    let rr = 0;
    for (let tries = 0; tries < 40; tries++) {
      y = BASE_Y - rand() * (1.25 + R_BASE);
      rr = Math.sqrt(rand()) * R_BASE;
      if (fits(rr, y, size)) break;
      rr = 0;
      y = GLASS_END + 0.2;
    }
    const a = rand() * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr);
    data.push({ p0, s, ph: rand() * Math.PI * 2, sp: 0.4 + rand() * 0.9, rot: new THREE.Euler(rand() * 6, rand() * 6, rand() * 6) });
    let pick = rand();
    let c = palette[0][0] as number;
    for (const [hex, w] of palette) {
      if (pick < w) {
        c = hex;
        break;
      }
      pick -= w;
    }
    col.setHex(c);
    grains.setColorAt(i, col);
  }
  if (grains.instanceColor) grains.instanceColor.needsUpdate = true;
  spin.add(grains);

  // ---------- parallax ----------
  // Esferas soltas em profundidades diferentes: as de perto passam rápido, as de longe quase não andam.
  // [x, y] em meia tela a partir do centro, z (a câmera está em 10), raio
  const FLOAT: [number, number, number, number, number][] = (
    phone
      ? [[-0.82, 0.5, 3.4, 0.15, 0], [0.8, 0.72, -5, 0.15, 1], [0.9, -0.5, -3, 0.13, 1], [-0.9, -0.42, 1.5, 0.1, 1]]
      : [[-0.86, 0.46, 4.2, 0.18, 0], [0.86, -0.56, 3.6, 0.15, 1], [0.74, 0.5, -3, 0.14, 1], [-0.66, 0.1, -5, 0.14, 1], [0.6, 0.06, -7, 0.14, 0], [-0.72, -0.66, 1.6, 0.1, 1]]
  ) as [number, number, number, number, number][];
  const floats = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(GRAIN_R, 7), gMat, FLOAT.length);
  floats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  floats.frustumCulled = false;
  FLOAT.forEach((f, i) => floats.setColorAt(i, col.setHex(palette[f[4]][0])));
  scene.add(floats);

  // ---------- layout ----------
  // A cápsula ocupa o espaço reservado pelo layout (.hero__art); o canvas cobre o hero inteiro.
  // Inclinada, com a tampa para cima e para a direita, em cima do nome FarmaSousa.
  const CAP_L = 3.0; // comprimento da cápsula fechada (unidades do modelo)
  const CAP_D = 1.3; // diâmetro
  const layout = { cx: 0.7, cy: 0.5, baseZ: -0.62, visW: 1, visH: 1, w: 1, h: 1, ppu: 1 };
  let settled = false; // fim do caminho: o último quadro já está desenhado
  const resize = () => {
    settled = false;
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    bgMat.uniforms.uRes.value.set(w, h);
    // a mesma inclinação no celular e no desktop (a caixa da hero é parecida nos dois)
    layout.baseZ = -0.62;

    let sx = w * 0.7;
    let sy = h * 0.5;
    let sw = w * 0.4;
    let sh = h * 0.6;
    const a = opts.anchor?.getBoundingClientRect();
    if (a && a.width > 0 && a.height > 0) {
      const c = canvas.getBoundingClientRect();
      sx = a.left + a.width / 2 - c.left;
      sy = a.top + a.height / 2 - c.top;
      sw = a.width;
      sh = a.height;
    }
    layout.cx = sx / w;
    layout.cy = sy / h;

    // caixa da cápsula girada, para caber inteira no espaço
    const th = Math.abs(layout.baseZ);
    const bw = CAP_L * Math.sin(th) + CAP_D * Math.cos(th);
    const bh = CAP_L * Math.cos(th) + CAP_D * Math.sin(th);
    const pxPerUnit = Math.min((sw * 0.9) / bw, (sh * 0.9) / bh);

    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const visW = visH * camera.aspect;
    layout.visW = visW;
    layout.visH = visH;
    layout.w = w;
    layout.h = h;
    layout.ppu = pxPerUnit;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  if (opts.anchor) ro.observe(opts.anchor);
  resize();

  // ---------- interação ----------
  const pointer = new THREE.Vector2();
  const tilt = new THREE.Vector2();
  const onMove = (e: PointerEvent) => {
    pointer.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  let target = 0;
  let prog = 0;
  let visible = true;
  let running = true;
  let held = false;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  io.observe(canvas);
  const onVis = () => (running = !document.hidden);
  document.addEventListener('visibilitychange', onVis);

  const clock = new THREE.Clock();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const w = new THREE.Vector3();
  let first = true;
  // "vida" da cápsula: 0 = parada no primeiro quadro, que é exatamente o pôster (o canvas entra por baixo dele
  // sem salto). Depois de wake(), o balanço, o giro dos grânulos e o mouse entram aos poucos.
  let life = 0;
  let waking = false;
  let lt = 0; // tempo "vivo" (só corre com vida)

  const frame = () => {
    raf = requestAnimationFrame(frame);
    if (!visible || !running || held || (settled && target >= 1)) {
      clock.getDelta();
      return;
    }
    const dt = Math.min(clock.getDelta(), 0.05);
    if (waking && life < 1) life = Math.min(1, life + dt / 1.4);
    const lv = smooth(0, 1, life);
    lt += dt * lv;
    const t = lt;

    prog += (target - prog) * Math.min(1, dt * 14);
    if (Math.abs(target - prog) < 0.0005) prog = target;
    settled = prog >= 1;
    const pose = capsulePath(prog, layout.w, layout.h, { x: layout.cx * layout.w, y: layout.cy * layout.h, len: CAP_L * layout.ppu });
    const unit = layout.visH / layout.h; // unidades do mundo por px
    tilt.x += (pointer.x * lv - tilt.x) * Math.min(1, dt * 3);
    tilt.y += (pointer.y * lv - tilt.y) * Math.min(1, dt * 3);

    // parallax: a câmera anda de lado com o mouse (no toque, balança sozinha bem devagar) e continua olhando
    // para o centro; o que está perto se desloca mais do que o que está longe
    const calm = 1 - 0.7 * pose.turn;
    const swayX = (tilt.x * 0.9 + Math.sin(t * 0.45) * 0.28 * lv) * calm;
    const swayY = (-tilt.y * 0.5 + Math.cos(t * 0.36) * 0.14 * lv) * calm;
    camera.position.set(swayX, swayY, 10);
    camera.lookAt(0, 0, 0);
    root.position.set((pose.x - layout.w / 2) * unit, (layout.h / 2 - pose.y) * unit, 0);
    root.scale.setScalar((pose.len / CAP_L) * unit);
    const gone = smooth(0.12, 0.34, prog);
    floats.visible = gone < 1 && life > 0;
    if (floats.visible) {
      for (let i = 0; i < FLOAT.length; i++) {
        const [x, y, z, r] = FLOAT[i];
        const far = (10 - z) / 10; // quanto a tela "mede" naquela profundidade
        const speed = 0.9 / (far * far);
        w.set((x * layout.visW * far) / 2, ((y * far) / 2 + prog * speed * far) * layout.visH + Math.sin(t * 0.7 + i * 1.7) * 0.07, z);
        sc.setScalar((r / GRAIN_R) * lv * (1 - gone));
        m4.compose(w, q.identity(), sc);
        floats.setMatrixAt(i, m4);
      }
      floats.instanceMatrix.needsUpdate = true;
    }
    rig.rotation.z = THREE.MathUtils.lerp(layout.baseZ, -Math.PI / 2, pose.turn) + tilt.x * 0.12 * calm;
    rig.rotation.x = (0.18 + tilt.y * 0.18) * (1 - pose.turn);
    rig.rotation.y = tilt.x * 0.25 * calm;
    rig.position.y = Math.sin(t * 0.9) * 0.06 * (1 - pose.turn);
    spin.rotation.y = t * 0.25 * (1 - pose.turn) - pose.roll;

    for (let i = 0; i < N; i++) {
      const d = data[i];
      v.copy(d.p0);
      v.x += Math.sin(t * d.sp + d.ph) * DRIFT;
      v.y += Math.cos(t * d.sp * 0.8 + d.ph) * DRIFT;
      v.z += Math.sin(t * d.sp * 0.6 + d.ph * 2) * DRIFT * 0.6;
      d.rot.x += dt * lv * d.sp * 0.6;
      d.rot.y += dt * lv * d.sp * 0.4;
      q.setFromEuler(d.rot);
      sc.setScalar(d.s);
      m4.compose(v, q, sc);
      grains.setMatrixAt(i, m4);
    }
    grains.instanceMatrix.needsUpdate = true;

    bgMat.uniforms.uTime.value = t;
    // o brilho verde e a sombra acompanham a cápsula; no fim o fundo vira o papel da página
    const bh = CAP_L * Math.cos(layout.baseZ) + CAP_D * Math.sin(-layout.baseZ);
    const bw = CAP_L * Math.sin(-layout.baseZ) + CAP_D * Math.cos(layout.baseZ);
    const px = pose.len / CAP_L / layout.h;
    const mix = THREE.MathUtils.lerp;
    bgMat.uniforms.uCap.value.set(pose.x / layout.w + swayX * 0.03, 1 - pose.y / layout.h + swayY * 0.03);
    bgMat.uniforms.uShadow.value.set(mix(bh * 0.5, CAP_L * RATIO * 0.62, pose.turn) * px, mix(bw * 0.42, CAP_L * 0.42, pose.turn) * px, Math.max(14 / layout.h, bh * 0.05 * px));
    bgMat.uniforms.uFade.value = smooth(0.62, 1, prog);
    renderer.render(scene, camera);
    if (first) {
      first = false;
      opts.onReady?.();
    }
  };
  // Antes do primeiro quadro, todos os shaders que ele usa são compilados em paralelo
  // (KHR_parallel_shader_compile): o quadro normal, a passada de transmissão do vidro (num alvo
  // fora da tela, sem tone mapping) e o verso do vidro nessa passada. Sem isso, o primeiro quadro
  // compila tudo de uma vez e trava a página por mais de 1 s logo depois da entrada.
  let raf = 0;
  const warmUp = async () => {
    await envReady; // os shaders da cena dependem do reflexo do ambiente
    if (!alive) return;
    renderer.compile(scene, camera);
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    renderer.setRenderTarget(rt);
    renderer.compile(scene, camera);
    glassMat.side = THREE.BackSide;
    glassMat.needsUpdate = true;
    renderer.compile(scene, camera);
    glassMat.side = THREE.DoubleSide;
    glassMat.needsUpdate = true;
    renderer.setRenderTarget(null);
    rt.dispose();
    await programsReady();
  };
  warmUp()
    .catch(() => undefined)
    .then(() => {
      if (alive) raf = requestAnimationFrame(frame);
    });

  return {
    setProgress: (p) => (target = p),
    wake: () => {
      waking = true;
    },
    hold: (on) => {
      held = on;
    },
    relayout: resize,
    dispose: () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
      renderer.dispose();
      envRT?.dispose();
    },
  };
}
