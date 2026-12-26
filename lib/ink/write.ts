import { drawInk, prepare, type Phrase, type Prepared, type Pt } from "./ink";
import strokes from "./strokes.json";
import type { Nib, Station } from "./types";

export type PhraseText = keyof typeof strokes;

/** Room around the baseline box, in em. Shared with the CSS width in signature.css (0.15 each side). */
export const PAD = { x: 0.15, top: 0.8, bottom: 0.45 };
export const phraseEm = (p: PhraseText) => strokes[p].width / 1000;

/** Straight strokes (crossbars, dots) arrive as two points; without points between them they would appear in one jump. */
function fill(pts: Pt[], len: number): Pt[] {
  if (pts.length > 2) return pts;
  const [a, b] = pts, n = Math.max(4, Math.ceil(len / 8));
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
}
const unit = (a: Pt, b: Pt): Pt => { const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / m, (b[1] - a[1]) / m]; };

type Move = { stroke: number; from: number; to: number; hop: boolean };

/** Writes one phrase on one canvas. Finished strokes are baked once; only the wet stroke is redrawn per frame. */
export class WriteSegment implements Station {
  kind = "write" as const;
  dur: number;
  start: Pt = [0, 0];
  end: Pt = [0, 0];
  top = 0;
  bottom = 0;
  private entry: Pt = [0, 0];
  endDir: Pt = [1, 0];
  private exit: Pt = [0, 0];
  private p: Prepared;
  private singles: Prepared[];
  private moves: Move[] = [];
  private baked = document.createElement("canvas");
  private bakedCount = 0;
  private left = 0;
  private dpr = 1;
  private em = 0;
  private color = "";
  private shown = "";

  constructor(public el: HTMLElement, private canvas: HTMLCanvasElement, phrase: PhraseText, public signing = false, public budget?: number) {
    this.p = prepare(strokes[phrase] as Phrase);
    this.p.strokes.forEach((s) => (s.pts = fill(s.pts, s.len)));
    // A hair over the true length, or rounding drops the last point of a finished stroke
    this.singles = this.p.strokes.map((s) => ({ width: this.p.width, total: s.len + 0.5, strokes: [s] }));
    this.dur = signing ? 2200 : 720;
    // Give every lift between strokes its share of the time
    let t = 0;
    const raw: Move[] = [];
    this.p.strokes.forEach((s, i) => {
      if (i) {
        const a = this.p.strokes[i - 1].pts.at(-1)!, b = s.pts[0];
        const w = 50 + Math.min(500, Math.hypot(b[0] - a[0], b[1] - a[1])) * 0.42;
        raw.push({ stroke: i, from: t, to: (t += w), hop: true });
      }
      raw.push({ stroke: i, from: t, to: (t += Math.max(30, s.len)), hop: false });
    });
    // The line leaves from the tail of the last letter. If the last stroke is a dot, or ends inside the letter, lift clear first
    const long = Math.max(0, this.p.strokes.findLastIndex((s) => s.len >= 120));
    const tail = this.p.strokes[long].pts, head = this.p.strokes[0].pts;
    this.exit = tail.at(-1)!;
    this.endDir = unit(tail.at(-5) ?? tail[0], this.exit);
    const right = Math.max(...tail.map((q) => q[0])), inside = right - this.exit[0] > 60;
    if (inside) { this.exit = [right + 70, -70]; this.endDir = [0.98, 0.2]; }
    // The line stops short of the first letter; the pen steps over
    this.entry = signing ? head[0] : [head[0][0] - 190, head[0][1] + 40];
    if (!signing) raw.unshift({ stroke: 0, from: -110, to: 0, hop: true });
    if (inside || long < this.p.strokes.length - 1) raw.push({ stroke: this.p.strokes.length, from: t, to: (t += 160), hop: true });
    const lead = raw[0].from;
    this.moves = raw.map((m) => ({ ...m, from: (m.from - lead) / (t - lead), to: (m.to - lead) / (t - lead) }));
  }

  private px([x, y]: Pt): Pt {
    return [this.left + (PAD.x + x / 1000) * this.em, this.top + (PAD.top + y / 1000) * this.em];
  }

  measure() {
    const r = this.el.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.left = r.left + window.scrollX;
    this.top = r.top + window.scrollY;
    this.bottom = this.top + r.height;
    this.em = r.width / (this.p.width / 1000 + 2 * PAD.x);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h || this.dpr !== dpr) {
      for (const c of [this.canvas, this.baked]) { c.width = w; c.height = h; }
      this.dpr = dpr;
      this.invalidate();
    }
    this.start = this.px(this.entry);
    this.start[0] = Math.max(6, this.start[0]);
    this.end = this.px(this.exit);
  }

  invalidate() {
    this.color = getComputedStyle(this.el).color;
    this.bakedCount = 0;
    this.shown = "";
    this.baked.getContext("2d")!.clearRect(0, 0, this.baked.width, this.baked.height);
  }

  private ink(ctx: CanvasRenderingContext2D, stroke: number, progress: number) {
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return drawInk(ctx, this.singles[stroke], progress, {
      x: PAD.x * this.em, y: PAD.top * this.em, width: (this.p.width / 1000) * this.em, color: this.color,
    });
  }

  private paint(done: number, wet: number): Pt | null {
    const key = `${done}:${wet}`;
    if (key === this.shown && wet === 0) return null;
    this.shown = key;
    const bctx = this.baked.getContext("2d")!, ctx = this.canvas.getContext("2d")!;
    if (done < this.bakedCount) {
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, this.baked.width, this.baked.height);
      this.bakedCount = 0;
    }
    while (this.bakedCount < done) this.ink(bctx, this.bakedCount++, 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (done) ctx.drawImage(this.baked, 0, 0);
    return wet > 0 ? this.ink(ctx, done, wet) : null;
  }

  draw(u: number): Nib {
    if (u <= 0) { this.paint(0, 0); return { x: this.start[0], y: this.start[1], lift: 0 }; }
    if (u >= 1) { this.paint(this.p.strokes.length, 0); return { x: this.end[0], y: this.end[1], lift: 0 }; }
    const m = this.moves.find((v) => u <= v.to) ?? this.moves.at(-1)!;
    const k = (u - m.from) / (m.to - m.from);
    if (m.hop) {
      this.paint(m.stroke, 0);
      const a = m.stroke ? this.px(this.p.strokes[m.stroke - 1].pts.at(-1)!) : this.start, b = this.px(this.p.strokes[m.stroke]?.pts[0] ?? this.exit);
      const e = k * k * (3 - 2 * k), lift = Math.sin(Math.PI * k);
      const rise = Math.min(10, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.18) * lift;
      return { x: a[0] + (b[0] - a[0]) * e, y: a[1] + (b[1] - a[1]) * e - rise, lift };
    }
    const tip = this.paint(m.stroke, Math.max(k, 1e-4));
    const at = tip ? ([this.left + tip[0], this.top + tip[1]] as Pt) : this.px(this.p.strokes[m.stroke].pts[0]);
    return { x: at[0], y: at[1], lift: 0 };
  }

  uAbove(y: number) {
    return this.bottom < y ? 1 : 0;
  }
}
