import type { PenView, Pose } from "./types";

/** Moves the inline SVG pen. Same silhouette and pose as the 3D pen, used until and unless WebGL takes over. */
export class SvgPen implements PenView {
  constructor(private svg: SVGSVGElement, private body: SVGGElement, private shadow: SVGGElement, private cap: SVGGElement) {}
  resize() {}
  show(p: Pose) {
    this.svg.style.opacity = String(1 - Math.min(1, p.turn * 2)); // the Instrument sheet has its own drawing of the parts
    this.cap.style.visibility = p.cap > 0 ? "visible" : "hidden";
    this.cap.setAttribute("transform", `translate(0 ${60 * (1 - p.cap)})`);
    this.cap.setAttribute("opacity", String(Math.min(1, p.cap * 3)));
    this.svg.style.transform = `translate(${p.x}px, ${p.y}px)`;
    this.body.setAttribute("transform", `translate(${p.shiftX} ${p.shiftY}) rotate(${p.lean}) scale(${p.scale})`);
    this.shadow.setAttribute(
      "transform",
      `translate(${p.shiftX * 0.5 + p.lift * 9} ${p.shiftY * 0.5 + p.lift * 11}) rotate(${p.lean + 13}) scale(${p.scale})`
    );
    this.shadow.setAttribute("opacity", String(1 - p.lift * 0.45));
  }
  dispose() { this.svg.style.opacity = "0"; }
}
