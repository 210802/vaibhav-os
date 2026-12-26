import type { Pt } from "./ink";
import type { Nib, Station } from "./types";

const N = 180;

/** The pen draws an SVG path that is already in the page. Without scripting the path is simply there. */
export class DrawSegment implements Station {
  kind = "write" as const;
  start: Pt = [0, 0];
  end: Pt = [0, 0];
  endDir: Pt = [1, 0];
  top = 0;
  bottom = 0;
  private local: Pt[];
  private table: Pt[] = [];

  constructor(public el: SVGPathElement, public dur: number, public budget: number) {
    const total = el.getTotalLength();
    this.local = Array.from({ length: N + 1 }, (_, i) => { const p = el.getPointAtLength((total * i) / N); return [p.x, p.y]; });
    el.setAttribute("pathLength", "1");
  }

  measure() {
    const m = this.el.getScreenCTM()!;
    this.table = this.local.map(([x, y]) => [m.a * x + m.e + window.scrollX, m.d * y + m.f + window.scrollY]);
    this.start = this.table[0];
    this.end = this.table[N];
    const a = this.table[N - 4], d = Math.hypot(this.end[0] - a[0], this.end[1] - a[1]) || 1;
    this.endDir = [(this.end[0] - a[0]) / d, (this.end[1] - a[1]) / d];
    this.top = Math.min(...this.table.map((p) => p[1]));
    this.bottom = Math.max(...this.table.map((p) => p[1]));
  }

  invalidate() {}

  draw(u: number): Nib {
    this.el.style.visibility = u > 0 ? "visible" : "hidden";
    this.el.style.strokeDasharray = u >= 1 ? "none" : `${u} 2`;
    const f = Math.min(1, Math.max(0, u)) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, a = this.table[i], b = this.table[i + 1];
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, lift: 0 };
  }

  uAbove(y: number) { return this.bottom < y ? 1 : 0; }
}
