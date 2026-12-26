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
  /** ms allowed from entering view to finished. Default is the heading promise. */
  budget?: number;
  /** Forget what is on the canvas (resize, theme change). */
  invalidate(): void;
  /** Furthest u whose ink lies above page-y. */
  uAbove(y: number): number;
}

/** Something the pen stops to make: a phrase or a drawing. Travelling lines and hops join these up. */
export interface Station extends Segment {
  /** Direction the pen is moving as it finishes. */
  endDir: Pt;
}

export type Pose = Nib & {
  lean: number;
  shiftX: number;
  shiftY: number;
  /** 0 writing, 1 lying flat and level for the Instrument sheet. */
  turn: number;
  /** 0 assembled, 1 taken apart. */
  open: number;
  /** 0 uncapped, 1 capped and at rest. */
  cap: number;
  /** Pixels per pen unit. */
  scale: number;
};

/** The pen's parts along its axis, in pen units: where each sits when assembled, its length, and where it sits taken apart. */
export const PARTS = {
  nib: { at: 0, len: 28, apart: 0 },
  feed: { at: 3, len: 23, apart: 36 },
  grip: { at: 21.6, len: 25, apart: 67 },
  converter: { at: 47, len: 39, apart: 100 },
  ink: { at: 55, len: 10, apart: 147 },
  barrel: { at: 46, len: 84.5, apart: 165 },
  cap: { at: 400, len: 64, apart: 256 },
} as const;
export type PartName = keyof typeof PARTS;
export const APART = 320;

/** Anything that can show the pen. Pose is in viewport pixels. */
export interface PenView {
  resize(w: number, h: number): void;
  show(pose: Pose): void;
  dispose(): void;
}

export const BASE_LEAN = 41;
/** Pixels per pen unit; the pen is 130 units long. */
export const penScale = (w: number) => (w < 760 ? 1.75 : Math.min(3.5, 2.3 + w / 1400));
