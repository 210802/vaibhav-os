export type Pt = [number, number];
export type Phrase = { width: number; strokes: number[][][] };

const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const turn = (a: Pt, b: Pt, c: Pt) => {
  const k = Math.abs(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(c[1] - b[1], c[0] - b[0]));
  return k > Math.PI ? 2 * Math.PI - k : k;
};

/** Hermite smoothing that keeps real corners (turns over ~109 degrees) sharp. */
function smooth(p: Pt[]): Pt[] {
  if (p.length < 3) return p;
  const out: Pt[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], d = p[i + 2] ?? c;
    const L = dist(b, c), n = Math.max(3, Math.ceil(L / 8));
    const dir = (u: Pt, v: Pt): Pt => { const m = dist(u, v) || 1; return [((v[0] - u[0]) / m) * L, ((v[1] - u[1]) / m) * L]; };
    const chord: Pt = [c[0] - b[0], c[1] - b[1]];
    const m1 = i > 0 && turn(a, b, c) > 1.9 ? chord : dir(a, c);
    const m2 = i < p.length - 2 && turn(b, c, d) > 1.9 ? chord : dir(b, d);
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = 3 * t2 - 2 * t3, h4 = t3 - t2;
      out.push([h1 * b[0] + h2 * m1[0] + h3 * c[0] + h4 * m2[0], h1 * b[1] + h2 * m1[1] + h3 * c[1] + h4 * m2[1]]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

export type Prepared = { width: number; total: number; strokes: { pts: Pt[]; len: number }[] };

export function prepare(phrase: Phrase): Prepared {
  const strokes = phrase.strokes.map((s) => {
    const pts = smooth(s as Pt[]);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]);
    return { pts, len };
  });
  return { width: phrase.width, strokes, total: strokes.reduce((a, s) => a + s.len, 0) };
}

/** Draws the phrase up to `progress` (0..1). Returns the nib position in canvas px, or null. */
export function drawInk(
  ctx: CanvasRenderingContext2D, p: Prepared, progress: number,
  o: { x: number; y: number; width: number; color: string; min?: number; max?: number }
): Pt | null {
  const s = o.width / p.width;
  const min = o.min ?? Math.max(1, 8.5 * s), max = o.max ?? 56 * s; // em units, so weight scales with size
  let left = p.total * Math.min(1, Math.max(0, progress));
  let tip: Pt | null = null;
  ctx.fillStyle = o.color;
  for (const { pts, len } of p.strokes) {
    if (left <= 0) break;
    const dot = len < 120;
    let w = dot ? max * 0.62 : min, run = 0;
    let A: Pt | null = null, B: Pt | null = null;
    for (let i = 0; i < pts.length; i++) {
      if (i) { const d = dist(pts[i - 1], pts[i]); run += d; left -= d; if (left <= 0) break; }
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const m = dist(a, b) || 1, dx = (b[0] - a[0]) / m, dy = (b[1] - a[1]) / m;
      // nib physics: pressure on downstrokes, hairline on upstrokes, eased so it never steps
      const press = Math.pow(Math.max(0, dy * 0.92 - dx * 0.15), 1.5);
      if (!dot) w += (min + (max - min) * press - w) * 0.16;
      const taper = dot ? 1 : Math.min(1, 0.35 + run / 60, 0.35 + (len - run) / 60);
      const r = (w * taper) / 2, X = o.x + pts[i][0] * s, Y = o.y + pts[i][1] * s;
      const l: Pt = [X - dy * r, Y + dx * r], q: Pt = [X + dy * r, Y - dx * r];
      if (A && B) { ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...l); ctx.lineTo(...q); ctx.lineTo(...B); ctx.fill(); }
      ctx.beginPath(); ctx.arc(X, Y, Math.max(0.3, r), 0, 7); ctx.fill();
      A = l; B = q; tip = [X, Y];
    }
  }
  return tip;
}
