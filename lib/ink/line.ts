import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import type { Pt } from "./ink";
import type { Nib, Segment, Station } from "./types";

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

function route(from: Station, to: Station): Pt[] {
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

  const home = to.el.closest("section")!, same = home === from.el.closest("section");
  const group = from.el.closest("[data-ink-group]");
  if (same) {
    // Down the empty right side, back above the next word
    const over = to.top - (small ? 14 : 30), cx = w * 0.5, r = small ? 14 : 26, side = small ? rail : w * 0.78;
    pts.push([sx + (side - sx) * 0.5, sy + 14], [side, sy + 90], [side, sy + 106], [side - (small ? 0 : 14), over - 90]);
    pts.push([cx + (side - cx) * 0.5, over + r * 0.4], ...loop(cx, over, r, Math.PI / 2, 1), [ex + 70, over + 4], [Math.max(6, ex - (small ? 5 : 20)), over + (ey - over) * 0.55], [ex, ey]);
    return pts;
  }
  if (from.signing && !small) {
    // The hero's right half is empty: one loose loop on the way down
    const cx = w * 0.79, cy = sy + (railEnd - sy) * 0.56, r = Math.min(46, w * 0.034);
    pts.push([Math.min(rail - 6, sx + 62), sy + 24], [Math.min(rail - 12, sx + 44), sy + 112]);
    pts.push(...loop(cx, cy, r, 0, 1, -0.2), [cx + r * 1.35, cy + r * 1.9], [cx + r * 1.1, railEnd - 10]);
  } else {
    let y0 = sy + (small ? 60 : 110);
    if (group) {
      // Leave a figure by the gutter and cross underneath it, never through the text beside it
      const box = (small ? group : group.parentElement!).getBoundingClientRect(), under = box.bottom + window.scrollY + (small ? 14 : 56);
      const gx = sx + (small ? 16 : 26);
      pts.push([gx, sy + 40], [gx, under - (small ? 26 : 60)], [gx + (small ? 24 : 60), under], [gx + (rail - gx) * 0.6, under]);
      y0 = under + (small ? 40 : 90);
    } else pts.push([sx + (rail - sx) * 0.45, sy + 16]);
    pts.push([rail, y0], [rail, y0 + 14]);
    const len = railEnd - y0 - 30, n = Math.max(1, Math.round(len / 420));
    for (let i = 1; i <= n; i++) pts.push([rail + (i % 2 ? -1 : 1) * Math.min(7, pad * 0.12), y0 + 30 + (len * i) / n]);
    const last = pts.at(-1)!;
    pts.push([last[0], last[1] + 14]);
  }
  // Sweep left with a loop, then drop towards the first letter
  const cx = Math.max(w * (small ? 0.52 : 0.46), ex + (rail - ex) * 0.42), r = small ? 20 : 34;
  pts.push([cx + (rail - cx) * 0.56, band + r * 0.5]);
  pts.push(...loop(cx, band, r, Math.PI / 2, 1));
  pts.push([Math.max(ex + 30, w * 0.24), band + r * 0.35]);
  // Come down the margin, clear of anything typeset above the target, and stop where the pen lifts or draws
  const margin = ex > w * 0.4 ? ex - 26 : Math.max(6, Math.min(ex - (small ? 6 : 26), pad * (small ? 0.4 : 0.66)));
  pts.push([margin, band + (ey - band) * 0.5]);
  if (ey - band > 220 && ex - margin > 14) pts.push([margin, ey - 46]);
  pts.push([ex, ey]);
  return pts;
}

/** A lift from one drawing to the next on the same sheet. Leaves no ink. */
export class HopSegment implements Segment {
  kind = "line" as const;
  el: Element;
  dur = 160;
  start: Pt = [0, 0];
  end: Pt = [0, 0];
  top = 0;
  bottom = 0;
  constructor(private from: Station, private to: Station) { this.el = to.el; }
  measure() {
    this.start = this.from.end;
    this.end = this.to.start;
    this.top = Math.min(this.start[1], this.end[1]);
    this.bottom = Math.max(this.start[1], this.end[1]);
  }
  invalidate() {}
  draw(u: number): Nib {
    const e = u * u * (3 - 2 * u), lift = Math.sin(Math.PI * u);
    return { x: this.start[0] + (this.end[0] - this.start[0]) * e, y: this.start[1] + (this.end[1] - this.start[1]) * e - lift * 12, lift };
  }
  uAbove(y: number) { return this.bottom < y ? 1 : 0; }
  dispose() {}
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

  constructor(svg: SVGSVGElement, private from: Station, private to: Station) {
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
