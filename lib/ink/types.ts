import type { Pt } from "./ink";

/** Where the nib is, in page pixels. `lift` is 0 on the paper and 1 at the top of a hop. */
export type Nib = { x: number; y: number; lift: number };

/** One stretch of the pen's journey. Coordinates are page pixels, valid after measure(). */
export interface Segment {
  kind: "write" | "line";
  el: Element;
  /** Nominal duration in ms at normal writing speed. */
  dur: number;
  start: Pt;
  end: Pt;
  top: number;
  bottom: number;
  /** The hero signature: written once on load, never taken back. */
  signing?: boolean;
  measure(): void;
  /** Ink up to u (0..1) and report the nib. */
  draw(u: number): Nib;
  /** Forget what is on the canvas (resize, theme change). */
  invalidate(): void;
  /** Furthest u whose ink lies above page-y. */
  uAbove(y: number): number;
}

export type Pose = Nib & { lean: number; shiftX: number; shiftY: number };

/** Anything that can show the pen. Pose is in viewport pixels. */
export interface PenView {
  resize(w: number, h: number): void;
  show(pose: Pose): void;
  dispose(): void;
}

export const BASE_LEAN = 41;
/** Pixels per pen unit; the pen is 130 units long. */
export const penScale = (w: number) => (w < 760 ? 1.75 : Math.min(3.5, 2.3 + w / 1400));
