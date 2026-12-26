import { penScale, type PenView, type Pose } from "./types";

/** Moves the inline SVG pen. Same silhouette and pose as the 3D pen, used until and unless WebGL takes over. */
export class SvgPen implements PenView {
  private scale = 3;
  constructor(private svg: SVGSVGElement, private body: SVGGElement, private shadow: SVGGElement) {}
  resize(w: number) { this.scale = penScale(w); }
  show(p: Pose) {
    this.svg.style.opacity = "1";
    this.svg.style.transform = `translate(${p.x}px, ${p.y}px)`;
    this.body.setAttribute("transform", `translate(${p.shiftX} ${p.shiftY}) rotate(${p.lean}) scale(${this.scale})`);
    this.shadow.setAttribute(
      "transform",
      `translate(${p.shiftX * 0.5 + p.lift * 9} ${p.shiftY * 0.5 + p.lift * 11}) rotate(${p.lean + 13}) scale(${this.scale})`
    );
    this.shadow.setAttribute("opacity", String(1 - p.lift * 0.45));
  }
  dispose() { this.svg.style.opacity = "0"; }
}
