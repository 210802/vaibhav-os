import { HopSegment, LineSegment } from "./line";
import { APART, BASE_LEAN, penScale, type Nib, type PenView, type Segment, type Station } from "./types";

const HEADING_BUDGET = 820; // ms from entering view to written; the promise is 900
const CAP = 1.25; // how far above normal writing speed the pen may go when nothing is due
const REST = 1100; // ms to cap the pen and lay it down
const ease01 = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The Instrument sheet, from 0 to 1 through its pin: lie flat, come apart, hold, reassemble, go back to work. */
const instrument = (p: number) => ({ turn: ease01(0, 0.17, p) - ease01(0.88, 0.985, p), open: ease01(0.15, 0.37, p) - ease01(0.74, 0.9, p) });
/** Fired on document when the pen signs off (detail true) or takes it back (false). */
export const SIGNED_OFF = "ink:signed-off";
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * One pen, one ordered list of segments. `pos` is the pen's place on that list in nominal ms.
 * Scroll sets a target place; the pen moves towards it with mass and a capped speed,
 * except that a heading in view is always finished on time and nothing off screen is waited for.
 */
export class Director {
  private writes = new Set<Station>();
  private lines: (LineSegment | HopSegment)[] = [];
  private track: { seg: Segment; t0: number; t1: number; on: [number, number]; from: number }[] = [];
  private due = new Map<Segment, number>();
  private views = new Set<PenView>();
  private svg: SVGSVGElement | null = null;
  private pos = 0;
  private speed = 0;
  private raf = 0;
  private last = 0;
  private dirty = true;
  private inked: number[] = [];
  private still = false;
  private held = false;
  /** The pinned Instrument sheet, when it is pinned. */
  private pin: { el: HTMLElement; top: number; travel: number } | null = null;
  private pinAt = 0;
  private rest = 0;
  private off = false;
  private lean = BASE_LEAN;
  private prev: Nib | null = null;
  private mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  private cleanup: (() => void)[] = [];

  add(seg: Station) {
    this.writes.add(seg);
    this.remeasure();
    return () => { this.writes.delete(seg); this.remeasure(); };
  }

  addView(v: PenView) {
    this.views.add(v);
    v.resize(document.documentElement.clientWidth, window.innerHeight);
    this.wake();
  }

  removeView(v: PenView) {
    this.views.delete(v);
    v.dispose();
  }

  start(svg: SVGSVGElement) {
    this.svg = svg;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = (t: EventTarget, e: string, f: EventListener) => {
      t.addEventListener(e, f, { passive: true });
      this.cleanup.push(() => t.removeEventListener(e, f));
    };
    const setMotion = () => { this.still = motion.matches; this.wake(); };
    this.still = motion.matches;
    on(motion, "change", setMotion);
    on(window, "scroll", () => this.wake());
    on(window, "resize", () => this.remeasure());
    on(document, "visibilitychange", () => { this.last = 0; this.wake(); });
    if (window.matchMedia("(pointer: fine)").matches)
      on(window, "pointermove", ((e: PointerEvent) => {
        this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
        if (window.scrollY < window.innerHeight) this.wake();
      }) as EventListener);
    const ro = new ResizeObserver(() => this.remeasure());
    ro.observe(svg.parentElement!);
    const theme = new MutationObserver(() => {
      this.writes.forEach((w) => w.invalidate());
      this.inked = [];
      this.wake();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    this.cleanup.push(() => ro.disconnect(), () => theme.disconnect());
    this.remeasure();
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.cleanup.forEach((f) => f());
    this.cleanup = [];
    this.lines.forEach((l) => l.dispose());
    this.lines = [];
    this.track = [];
    [...this.views].forEach((v) => this.removeView(v));
    this.svg = null;
    this.pos = this.speed = 0;
    this.prev = null;
    this.rest = this.pinAt = 0;
    this.off = false;
  }

  private remeasure() { this.dirty = true; this.wake(); }

  private wake() {
    if (!this.raf && this.svg && !document.hidden) this.raf = requestAnimationFrame(this.frame);
  }

  private measure() {
    this.dirty = false;
    const at = this.locate(this.pos); // keep the pen on the same stroke when durations change
    const writes = [...this.writes]
      .sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    writes.forEach((w) => w.measure());
    const same = this.track.filter((t) => t.seg.kind === "write").map((t) => t.seg);
    if (same.length !== writes.length || same.some((s, i) => s !== writes[i])) {
      this.lines.forEach((l) => l.dispose());
      this.lines = writes.slice(1).map((w, i) => {
        const group = w.el.closest("[data-ink-group]");
        return group && group === writes[i].el.closest("[data-ink-group]") ? new HopSegment(writes[i], w) : new LineSegment(this.svg!, writes[i], w);
      });
    }
    this.lines.forEach((l) => l.measure());

    const vh = window.innerHeight, max = document.documentElement.scrollHeight - vh;
    const pin = document.querySelector<HTMLElement>("[data-ink-pin]");
    const pinned = pin && getComputedStyle(pin.firstElementChild!).position === "sticky";
    const early = vh * 0.45; // start turning while the sheet is still sliding into place
    this.pin = pinned ? { el: pin, top: pin.getBoundingClientRect().top + window.scrollY - early, travel: pin.offsetHeight - vh + early } : null;
    if (pin && !this.pin) for (const v of ["--turn", "--open"]) pin.style.removeProperty(v);
    let t = 0, before = 0;
    this.track = [];
    writes.forEach((w, i) => {
      const enter = Math.max(before, clamp((w.top + w.bottom) / 2 - vh * 0.88, 0, Math.max(0, max - 2)));
      before = enter;
      if (i) {
        const l = this.lines[i - 1];
        let begin = clamp(l.start[1] - vh * 0.55, 0, Math.max(0, enter - 1)), from = 0;
        if (this.pin && l instanceof LineSegment && l.start[1] <= this.pin.top + vh && l.end[1] > this.pin.top + this.pin.travel) {
          // While the pen is in pieces it cannot write: the line waits, then resumes where the reader is
          begin = Math.min(enter - 1, this.pin.top + this.pin.travel * 0.98);
          from = l.uAbove(begin + vh * 0.5);
        }
        const figure = l instanceof LineSegment && writes[i - 1].el.closest("[data-ink-group]");
        if (figure) {
          // Passing under a study, the barrel would lie across its text: go straight on to the margin
          const small = document.documentElement.clientWidth < 760, box = (small ? figure : figure.parentElement!).getBoundingClientRect();
          begin = Math.min(begin, this.track.at(-1)!.on[0]);
          from = l.uAbove(box.bottom + window.scrollY + (small ? 58 : 165));
        }
        this.track.push({ seg: l, t0: t, t1: (t += l.dur), on: [begin, enter], from });
      }
      this.track.push({ seg: w, t0: t, t1: (t += w.dur), on: [enter, enter], from: 0 });
    });
    const again = at && this.track.find((s) => s.seg === at.seg);
    if (again) this.pos = again.t0 + at.u * (again.t1 - again.t0);
    this.inked = [];
    this.views.forEach((v) => v.resize(document.documentElement.clientWidth, vh));
  }

  private locate(pos: number) {
    const s = this.track.find((v) => pos <= v.t1) ?? this.track.at(-1);
    return s && { seg: s.seg, u: clamp((pos - s.t0) / (s.t1 - s.t0)) };
  }

  /** How far along the list this scroll position asks the pen to be. */
  private target(y: number, now: number) {
    let goal = 0;
    for (const s of this.track) {
      const { seg, on } = s;
      if (seg.signing) { goal = s.t1; continue; }
      if (seg.kind === "line") {
        const u = s.from + (1 - s.from) * clamp((y - on[0]) / Math.max(1, on[1] - on[0]));
        if (y > on[0]) goal = Math.max(goal, s.t0 + u * (s.t1 - s.t0));
      } else if (y >= on[0]) {
        goal = s.t1;
        if (!this.due.has(seg)) this.due.set(seg, now + (seg.budget ?? HEADING_BUDGET));
      } else this.due.delete(seg);
    }
    return goal;
  }

  /** Nobody waits for ink they cannot see: jump the pen over anything outside the viewport. */
  private skip(goal: number, y: number, vh: number) {
    for (const s of this.track) {
      if (goal > this.pos && s.t1 > this.pos) {
        const u = s.seg.uAbove(y);
        if (u > 0) this.pos = Math.max(this.pos, Math.min(goal, s.t0 + u * (s.t1 - s.t0)));
        if (u < 1) break;
      }
    }
    for (let i = this.track.length - 1; i >= 0 && goal < this.pos; i--) {
      const s = this.track[i];
      if (s.t0 >= this.pos) continue;
      const u = s.seg.kind === "line" ? s.seg.uAbove(y + vh) : s.seg.top > y + vh ? 0 : 1;
      this.pos = Math.max(goal, Math.min(this.pos, s.t0 + u * (s.t1 - s.t0)));
      if (u > 0) break;
    }
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (document.hidden || !this.svg) return;
    const dt = this.last ? Math.min(50, now - this.last) : 16;
    this.last = now;
    if (this.dirty) this.measure();
    if (!this.track.length) return;
    const y = window.scrollY, vh = window.innerHeight;

    if (this.still) this.pos = this.track.at(-1)!.t1;
    else if (!this.held) {
      const goal = this.target(y, now);
      this.skip(goal, y, vh);
      const gap = goal - this.pos;
      let need = 0;
      for (const s of this.track) {
        const by = this.due.get(s.seg);
        if (by !== undefined && s.t1 > this.pos) need = Math.max(need, (s.t1 - this.pos) / Math.max(16, by - now));
      }
      const signing = this.locate(this.pos)?.seg.signing && gap > 0;
      const cap = Math.max(signing ? 1 : CAP, need, gap < 0 ? 2.5 : 0);
      const want = Math.sign(gap) * Math.min(cap, Math.max(0.12, Math.abs(gap) / 90));
      this.speed += (want - this.speed) * (1 - Math.exp(-dt / 60));
      if (need > this.speed && gap > 0) this.speed = need;
      const step = this.speed * dt;
      if (Math.abs(step) >= Math.abs(gap) || gap === 0) { this.pos = goal; this.speed = 0; }
      else this.pos += step;
    }

    const nib = this.ink();
    const end = this.track.at(-1)!.t1, off = this.pos >= end && this.track.length > 1;
    if (off !== this.off) {
      this.off = off;
      document.dispatchEvent(new CustomEvent(SIGNED_OFF, { detail: off }));
    }
    const moving = this.pose(nib, y, vh, dt);
    if (this.speed !== 0 || moving) this.wake();
    else this.last = 0;
  };

  /** Bring every segment up to date with `pos`; untouched segments cost nothing. */
  private ink(): Nib {
    let nib: Nib | null = null;
    this.track.forEach((s, i) => {
      const u = clamp((this.pos - s.t0) / (s.t1 - s.t0));
      const here = !nib && this.pos <= s.t1;
      if (this.inked[i] !== u || here) {
        const n = s.seg.draw(u);
        this.inked[i] = u;
        if (here) nib = n;
      }
    });
    if (this.still) nib = this.track[0].seg.draw(1); // reduced motion: the pen rests beside the signature
    return nib!;
  }

  private pose(nib: Nib, y: number, vh: number, dt: number) {
    const vx = this.prev ? (nib.x - this.prev.x) / dt : 0;
    this.prev = nib;
    const ease = 1 - Math.exp(-dt / 160);
    const w = document.documentElement.clientWidth, p = this.pin ? clamp((y - this.pin.top) / this.pin.travel) : 0;
    this.pinAt += (p - this.pinAt) * (1 - Math.exp(-dt / 110));
    if (Math.abs(p - this.pinAt) < 0.0005) this.pinAt = p;
    const { turn, open } = instrument(this.pinAt);
    if (this.pin) {
      this.pin.el.style.setProperty("--turn", turn.toFixed(4));
      this.pin.el.style.setProperty("--open", open.toFixed(4));
    }
    const restTo = this.off && !this.still && !this.held ? 1 : 0;
    this.rest = restTo ? Math.min(1, this.rest + dt / REST) : Math.max(0, this.rest - dt / 260);
    const lean = this.still ? BASE_LEAN : BASE_LEAN + clamp(vx * 5, -8, 8);
    this.lean += (lean - this.lean) * ease;
    // Parallax only while the pen rests on the first sheet, so the nib never leaves wet ink
    const rest = !this.still && !this.held && this.speed === 0 && y < vh * 0.6 ? 1 : 0;
    const tx = this.mouse.x * 6 * rest, ty = this.mouse.y * 6 * rest;
    this.mouse.sx += (tx - this.mouse.sx) * ease * (rest ? 1 : 3) ;
    this.mouse.sy += (ty - this.mouse.sy) * ease * (rest ? 1 : 3);
    if (!rest && this.speed !== 0) { this.mouse.sx *= 0.6; this.mouse.sy *= 0.6; }
    const laid = ease01(0, 0.75, this.rest), cap = ease01(0.3, 1, this.rest), size = penScale(w), small = w < 760;
    let px = nib.x + laid * (small ? -50 : 225), py = nib.y - y + laid * (small ? 132 : 58), scale = size, angle = this.lean + laid * 41;
    if (turn > 0 && this.pin) {
      const box = this.pin.el.firstElementChild!.firstElementChild!.getBoundingClientRect(), unit = box.width / APART;
      scale = size + (unit - size) * Math.max(open, turn * 0.6);
      const x0 = box.left + box.width / 2 - 65 * scale;
      px += (x0 + (box.left - x0) * open - px) * turn;
      py += (box.top + box.height / 2 - py) * turn;
      angle += (90 - angle) * turn;
    }
    const pose = {
      x: px, y: py, lift: Math.max(nib.lift, laid * 0.5, turn), lean: angle, shiftX: this.mouse.sx, shiftY: this.mouse.sy, turn, open, cap, scale,
    };
    this.views.forEach((v) => v.show(pose));
    return Math.abs(lean - this.lean) > 0.05 || Math.abs(tx - this.mouse.sx) > 0.05 || Math.abs(ty - this.mouse.sy) > 0.05 || p !== this.pinAt || this.rest !== restTo;
  }

  /** Resolves once the opening signature is on the paper. */
  async signed() {
    while (this.svg && !(this.track.length && this.pos >= this.track[0].t1)) await new Promise((r) => setTimeout(r, 120));
  }

  /** For scripts/qa only: put the pen at u of the nth segment and keep it there. */
  hold(index: number, u: number) {
    this.held = true;
    this.speed = 0;
    const s = this.track[index];
    this.pos = s.t0 + u * (s.t1 - s.t0);
    this.wake();
    return { kind: s.seg.kind, count: this.track.length };
  }
  release() { this.held = false; this.wake(); }
  progress() { return this.track.map((s) => clamp((this.pos - s.t0) / (s.t1 - s.t0))); }
}

export const director = new Director();
