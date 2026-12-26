import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import type { Pt } from "./ink";
import type { Nib, Segment } from "./types";
import type { WriteSegment } from "./write";

gsap.registerPlugin(DrawSVGPlugin);

const STEP = 5; // px between samples in the lookup table

/** Smooth curve through the points. Handles scale with each segment, so uneven spacing never folds the line.
    Also returns points at equal distances: asking the browser with getPointAtLength took 230ms per page. */
function spline(p: Pt[]) {
  /** Direction at a point, leaning towards its nearer neighbour. */
  const tangent = (q: Pt[], i: number): Pt => {
    const a = q[i - 1] ?? q[i], b = q[i], c = q[i + 1] ?? q[i];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e9, r = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1e9;
    const x = (b[0] - a[0]) / l / l + (c[0] - b[0]) / r / r, y = (b[1] - a[1]) / l / l + (c[1] - b[1]) / r / r;
    const m = Math.hypot(x, y) || 1;
    return [x / m, y / m];
  };
  const n = (v: number) => v.toFixed(1);
  const fine: Pt[] = [p[0]];
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const b = p[i], c = p[i + 1], h = Math.hypot(c[0] - b[0], c[1] - b[1]) * 0.36, u = tangent(p, i), v = tangent(p, i + 1);
    d += `C${n(b[0] + u[0] * h)} ${n(b[1] + u[1] * h)} ${n(c[0] - v[0] * h)} ${n(c[1] - v[1] * h)} ${n(c[0])} ${n(c[1])}`;
    const q = [b, [b[0] + u[0] * h, b[1] + u[1] * h], [c[0] - v[0] * h, c[1] - v[1] * h], c], steps = Math.max(8, Math.ceil(h));
    for (let k = 1; k <= steps; k++) {
      const t = k / steps, s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
      fine.push([w.reduce((a, m, j) => a + m * q[j][0], 0), w.reduce((a, m, j) => a + m * q[j][1], 0)]);
    }
  }
  const run = [0];
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const total = run.at(-1)!, count = Math.max(2, Math.ceil(total / STEP));
  let j = 1;
  const table = Array.from({ length: count + 1 }, (_, i): Pt => {
    const at = (total * i) / count;
    while (j < run.length - 1 && run[j] < at) j++;
    const k = Math.min(1, (at - run[j - 1]) / (run[j] - run[j - 1] || 1)), a = fine[j - 1], b = fine[j];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  });
  return { d, table, total };
}

/** The line between two headings: out to the right margin, down past the text, back across the empty head of the next sheet. */
const loop = (cx: number, cy: number, r: number, from: number, dir: 1 | -1, slant = 0.22): Pt[] =>
  Array.from({ length: 9 }, (_, i) => {
    const a = from + (dir * i * Math.PI) / 4, grow = 1 - i * 0.012;
    const x = Math.cos(a) * r * grow, y = Math.sin(a) * r * 0.84 * grow;
    return [cx + x - y * slant, cy + y];
  });

function route(from: WriteSegment, to: WriteSegment): Pt[] {
  const w = document.documentElement.clientWidth;
  const sheet = to.el.closest("section")!.getBoundingClientRect();
  const sheetTop = sheet.top + window.scrollY;
  const small = w < 760;
  const pad = parseFloat(getComputedStyle(from.el.closest("section")!).paddingRight);
  const rail = w - pad * 0.48;
  const [sx, sy] = from.end, [ex, ey] = to.start;
  // Stay in the empty head of the sheet even when the phrase itself sits lower down
  const headroom = parseFloat(getComputedStyle(to.el.closest("section")!).paddingTop);
  const band = sheetTop + Math.min((to.top - sheetTop) * (small ? 0.32 : 0.36), headroom * 0.5);
  const [ox, oy] = from.endDir, lead = small ? 9 : 22;
  const pts: Pt[] = [[sx, sy], [sx + ox * lead, sy + oy * lead]];
  const railEnd = sheetTop - (small ? 60 : 84);

  if (from.signing && !small) {
    // The hero's right half is empty: one loose loop on the way down
    const cx = w * 0.79, cy = sy + (railEnd - sy) * 0.56, r = Math.min(46, w * 0.034);
    pts.push([Math.min(rail - 6, sx + 62), sy + 24], [Math.min(rail - 12, sx + 44), sy + 112]);
    pts.push(...loop(cx, cy, r, 0, 1, -0.2), [cx + r * 1.35, cy + r * 1.9], [cx + r * 1.1, railEnd - 10]);
  } else {
    pts.push([sx + (rail - sx) * 0.45, sy + 16], [rail, sy + (small ? 60 : 110)], [rail, sy + (small ? 72 : 126)]);
    const len = railEnd - sy - 140, n = Math.max(1, Math.round(len / 420));
    for (let i = 1; i <= n; i++) pts.push([rail + (i % 2 ? -1 : 1) * Math.min(7, pad * 0.12), sy + 140 + (len * i) / n]);
    const last = pts.at(-1)!;
    pts.push([last[0], last[1] + 14]);
  }
  // Sweep left with a loop, then drop onto the first letter
  const cx = Math.max(w * (small ? 0.52 : 0.46), ex + (rail - ex) * 0.42), r = small ? 20 : 34;
  pts.push([cx + (rail - cx) * 0.56, band + r * 0.5]);
  pts.push(...loop(cx, band, r, Math.PI / 2, 1));
  pts.push([Math.max(ex + 30, w * 0.24), band + r * 0.35]);
  // Come down the left margin and stop just short of the first letter, where the pen lifts
  pts.push([Math.max(6, ex - (small ? 6 : 26)), band + (ey - band) * 0.5], [ex, ey]);
  return pts;
}

export class LineSegment implements Segment {
  kind = "line" as const;
  el: SVGPathElement;
  dur = 1;
  start: Pt = [0, 0];
  end: Pt = [0, 0];
  top = 0;
  bottom = 0;
  private table: Pt[] = [];
  private low: number[] = []; // running maximum of y, for uAbove
  private tween: gsap.core.Tween | null = null;
  private d = "";

  constructor(svg: SVGSVGElement, private from: WriteSegment, private to: WriteSegment) {
    this.el = document.createElementNS("http://www.w3.org/2000/svg", "path");
    svg.appendChild(this.el);
  }

  /** Call after both neighbours have been measured. */
  measure() {
    const { d, table, total } = spline(route(this.from, this.to));
    if (d === this.d) return;
    this.d = d;
    this.el.setAttribute("d", d);
    this.table = table;
    let max = -Infinity;
    this.low = this.table.map((q) => (max = Math.max(max, q[1])));
    this.start = this.table[0];
    this.end = table.at(-1)!;
    this.top = Math.min(...this.table.map((q) => q[1]));
    this.bottom = max;
    this.dur = total / 1.9;
    this.tween?.kill();
    this.tween = gsap.fromTo(this.el, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1, ease: "none", paused: true });
  }

  invalidate() {}

  draw(u: number): Nib {
    this.el.style.visibility = u > 0 ? "visible" : "hidden"; // a round cap would leave a dot at zero
    this.tween?.progress(u);
    const f = Math.min(1, Math.max(0, u)) * (this.table.length - 1), i = Math.min(this.table.length - 2, Math.floor(f)), k = f - i;
    const a = this.table[i], b = this.table[i + 1];
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, lift: 0 };
  }

  uAbove(y: number) {
    const i = this.low.findIndex((v) => v >= y);
    return i < 0 ? 1 : i / (this.low.length - 1);
  }

  dispose() {
    this.tween?.kill();
    this.el.remove();
  }
}
