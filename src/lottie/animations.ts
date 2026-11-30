/**
 * Hand-authored Lottie (bodymovin) animations, built as data so they stay tiny and on-brand.
 * Motion rules (LottieFiles motion-design skill): one personality ("Corporate/Calm" health brand),
 * signature ease = decelerate for entrances, sine in-out for ambient loops, linear only for clocks.
 */
type RGBA = [number, number, number, number];
const hex = (h: string, a = 1): RGBA => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, a];
};

const GREEN = hex('#1DBA80');
const NAVY = hex('#0A2A5E');
const WHITE = hex('#ffffff');

// Bodymovin: cubic-bezier(x1, y1, x2, y2) => o = (x1, y1) outgoing, i = (x2, y2) incoming
const decel = { o: { x: [0.23], y: [1] }, i: { x: [0.32], y: [1] } }; // cubic-bezier(0.23, 1, 0.32, 1)
const sine = { o: { x: [0.37], y: [0] }, i: { x: [0.63], y: [1] } }; // cubic-bezier(0.37, 0, 0.63, 1)
const linear = { o: { x: [0], y: [0] }, i: { x: [1], y: [1] } };

const kf = (frames: [number, number[]][], easing = decel) =>
  frames.map(([t, s], idx) => (idx < frames.length - 1 ? { t, s, ...easing } : { t, s }));

const tr = (extra: Record<string, unknown> = {}) => ({
  ty: 'tr',
  p: { a: 0, k: [0, 0] },
  a: { a: 0, k: [0, 0] },
  s: { a: 0, k: [100, 100] },
  r: { a: 0, k: 0 },
  o: { a: 0, k: 100 },
  ...extra,
});

const stroke = (c: RGBA, w: number) => ({ ty: 'st', c: { a: 0, k: c }, o: { a: 0, k: 100 }, w: { a: 0, k: w }, lc: 2, lj: 2 });
const fill = (c: RGBA) => ({ ty: 'fl', c: { a: 0, k: c }, o: { a: 0, k: 100 }, r: 1 });
const path = (v: number[][], closed = false) => ({
  ty: 'sh',
  ks: { a: 0, k: { i: v.map(() => [0, 0]), o: v.map(() => [0, 0]), v, c: closed } },
});
const ellipse = (d: number) => ({ ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [d, d] } });

const layer = (nm: string, shapes: unknown[], op: number, ks: Record<string, unknown> = {}, ind = 1) => ({
  ddd: 0,
  ind,
  ty: 4,
  nm,
  sr: 1,
  ks: {
    o: { a: 0, k: 100 },
    r: { a: 0, k: 0 },
    p: { a: 0, k: [50, 50, 0] },
    a: { a: 0, k: [0, 0, 0] },
    s: { a: 0, k: [100, 100, 100] },
    ...ks,
  },
  ao: 0,
  shapes,
  ip: 0,
  op,
  st: 0,
  bm: 0,
});

const comp = (nm: string, op: number, layers: unknown[], w = 100, h = 100) => ({
  v: '5.7.4',
  fr: 60,
  ip: 0,
  op,
  w,
  h,
  nm,
  ddd: 0,
  assets: [],
  layers,
});

/** Pulse ring + check mark — "Aqui tem Farmácia Popular / é seu direito". */
export function checkPulse() {
  const op = 120;
  return comp('check-pulse', op, [
    layer('check', [
      {
        ty: 'gr',
        it: [
          path([[-14, 1], [-4, 11], [16, -10]]),
          stroke(WHITE, 7),
          { ty: 'tm', s: { a: 0, k: 0 }, e: { a: 1, k: kf([[14, [0]], [40, [100]]]) }, o: { a: 0, k: 0 }, m: 1 },
          tr(),
        ],
      },
    ], op, {}, 1),
    layer('disc', [{ ty: 'gr', it: [ellipse(60), fill(GREEN), tr()] }], op, {
      s: { a: 1, k: kf([[0, [88, 88, 100]], [22, [100, 100, 100]]]) },
    }, 2),
    layer('ring', [{ ty: 'gr', it: [ellipse(60), stroke(GREEN, 3), tr()] }], op, {
      s: { a: 1, k: kf([[30, [100, 100, 100]], [100, [150, 150, 100]]], sine) },
      o: { a: 1, k: kf([[30, [70]], [100, [0]]], sine) },
    }, 3),
  ]);
}

/** Clock with sweeping hands — "Aberto todos os dias". Linear is correct for clocks. */
export function clock() {
  const op = 240;
  const hand = (len: number, w: number, c: RGBA, turns: number, ind: number) =>
    layer(`hand-${ind}`, [{ ty: 'gr', it: [path([[0, 4], [0, -len]]), stroke(c, w), tr()] }], op, {
      r: { a: 1, k: kf([[0, [0]], [op, [360 * turns]]], linear) },
    }, ind);
  const ticks = [0, 90, 180, 270].map((deg) => {
    const a = (deg * Math.PI) / 180;
    const p = (r: number) => [Math.round(Math.sin(a) * r * 100) / 100, Math.round(-Math.cos(a) * r * 100) / 100];
    return { ty: 'gr', it: [path([p(28), p(33)]), stroke(NAVY, 3), tr()] };
  });
  return comp('clock', op, [
    layer('pin', [{ ty: 'gr', it: [ellipse(8), fill(NAVY), tr()] }], op, {}, 1),
    hand(26, 3.5, GREEN, 1, 2),
    hand(16, 5, NAVY, 1 / 12, 3),
    layer('ticks', ticks, op, {}, 4),
    layer('face', [{ ty: 'gr', it: [ellipse(76), stroke(NAVY, 5), tr()] }], op, {}, 5),
    layer('bg', [{ ty: 'gr', it: [ellipse(76), fill(hex('#E2F3EA')), tr()] }], op, {}, 6),
  ]);
}

/** Delivery: location pin drop with ground ripple — "Entrega gratuita". */
export function pinDrop() {
  const op = 120;
  const pin = {
    ty: 'gr',
    it: [
      {
        ty: 'sh',
        ks: {
          a: 0,
          k: {
            c: true,
            v: [[0, -26], [18, -8], [0, 22], [-18, -8]],
            i: [[-10, 0], [0, -10], [0, 0], [0, 10]],
            o: [[10, 0], [0, 10], [0, 0], [0, -10]],
          },
        },
      },
      fill(GREEN),
      tr(),
    ],
  };
  const dot = { ty: 'gr', it: [ { ...ellipse(12), p: { a: 0, k: [0, -8] } }, fill(WHITE), tr()] };
  return comp('pin-drop', op, [
    layer('pin', [dot, pin], op, {
      p: { a: 1, k: kf([[0, [50, 30, 0]], [26, [50, 52, 0]], [60, [50, 46, 0]], [90, [50, 52, 0]]], sine) },
    }, 1),
    layer('ripple', [{ ty: 'gr', it: [{ ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [30, 8] } }, stroke(NAVY, 2.5), tr()] }], op, {
      p: { a: 0, k: [50, 78, 0] },
      s: { a: 1, k: kf([[24, [60, 60, 100]], [80, [180, 180, 100]]], sine) },
      o: { a: 1, k: kf([[24, [80]], [80, [0]]], sine) },
    }, 2),
  ]);
}

export interface LottieDef {
  data: () => object;
  /** frame shown when prefers-reduced-motion is on (drawing complete, not mid-trim) */
  staticFrame: number;
}

export const LOTTIES: Record<string, LottieDef> = {
  check: { data: checkPulse, staticFrame: 44 },
  clock: { data: clock, staticFrame: 0 },
  pin: { data: pinDrop, staticFrame: 60 },
};
