"use client";

import { useEffect, useRef } from "react";
import { director } from "@/lib/ink/director";
import { SvgPen } from "@/lib/ink/pen-svg";
import type { Pen3D } from "@/lib/ink/pen-3d";

type QaWindow = Window & { __ink?: { director: typeof director; pen: Pen3D | null } };

function canUse3D() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (window.innerWidth < 760) return false; // the 3D pen is mostly off a phone's screen, and starting it stalls slow ones
  return typeof WebGL2RenderingContext !== "undefined";
}

/** The line's SVG, the pen, and the one place that starts and stops the director. */
export default function InkStage() {
  const line = useRef<SVGSVGElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const body = useRef<SVGGElement>(null);
  const shade = useRef<SVGGElement>(null);
  const cap = useRef<SVGGElement>(null);

  useEffect(() => {
    let alive = true;
    const flat = new SvgPen(svg.current!, body.current!, shade.current!, cap.current!);
    director.start(line.current!);
    director.addView(flat);

    const qa = new URLSearchParams(window.location.search).has("inkqa");
    if (qa) (window as QaWindow).__ink = { director, pen: null };

    const load = async () => {
      if (!alive || !canUse3D()) return;
      const { Pen3D } = await import("@/lib/ink/pen-3d");
      // Starting WebGL blocks the main thread, so do it while the pen is resting, not while it signs
      await director.signed();
      if (!alive) return;
      // A canvas of its own: a WebGL context cannot be taken back once disposed
      const canvas = document.createElement("canvas");
      layer.current!.appendChild(canvas);
      let pen: Pen3D;
      try {
        // Throws without hardware WebGL; the SVG pen is the better pen there
        pen = new Pen3D(canvas, () => { director.removeView(pen); canvas.remove(); director.addView(flat); delete document.documentElement.dataset.pen; });
        await pen.prepare();
      } catch { canvas.remove(); return; }
      if (!alive) { pen.dispose(); canvas.remove(); return; }
      director.addView(pen);
      director.removeView(flat);
      document.documentElement.dataset.pen = "3d";
      if (qa) (window as QaWindow).__ink!.pen = pen;
    };
    const t = window.setTimeout(load, 250); // the hero has started writing by now
    const stage = layer.current!;
    return () => {
      alive = false;
      window.clearTimeout(t);
      director.stop();
      delete document.documentElement.dataset.pen;
      stage.querySelectorAll("canvas").forEach((c) => c.remove());
    };
  }, []);

  return (
    <>
      <svg ref={line} className="s-line" aria-hidden width="1" height="1" />
      <div ref={layer} className="s-pen" aria-hidden>
        <svg ref={svg} width="1" height="1">
          <defs>
            <linearGradient id="pen-lacquer">
              <stop offset="0" stopColor="#0a1338" /><stop offset="0.26" stopColor="#2c3c80" /><stop offset="0.34" stopColor="#8b98cc" />
              <stop offset="0.42" stopColor="#1c2a68" /><stop offset="0.8" stopColor="#0b1438" /><stop offset="1" stopColor="#18245a" />
            </linearGradient>
            <linearGradient id="pen-silver">
              <stop offset="0" stopColor="#7d838e" /><stop offset="0.35" stopColor="#f3f5f7" /><stop offset="0.65" stopColor="#b4b9c2" /><stop offset="1" stopColor="#6c727d" />
            </linearGradient>
            <linearGradient id="pen-shade" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#0a1026" stopOpacity="0.34" /><stop offset="1" stopColor="#0a1026" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g ref={shade}><path d="M0 0L5-22L9-92L-7-92L-4-22Z" fill="url(#pen-shade)" /></g>
          <g ref={body}>
            <g transform="scale(1 0.825)">
              <path d="M0 0C1.2-5 4.7-9 4.7-14.5L3.8-28H-3.8L-4.7-14.5C-4.7-9-1.2-5 0 0Z" fill="url(#pen-silver)" />
              <path d="M0-1V-13.4" stroke="#20263a" strokeWidth="0.24" /><circle cy="-14.5" r="1.15" fill="#20263a" />
              <path d="M-4.8-22.4H4.8L4.5-25L5.6-46H-5.6L-4.5-25Z" fill="url(#pen-lacquer)" />
              <path d="M-6.4-46H6.4V-47.6H-6.4Z" fill="url(#pen-silver)" />
              <path d="M-6.3-47.6H6.3L6.8-76L6.5-94L4.5-125H-4.5L-6.5-94L-6.8-76Z" fill="url(#pen-lacquer)" />
              <path d="M-4.6-125H4.6L3.4-129Q0-131.4-3.4-129Z" fill="url(#pen-silver)" />
              <g ref={cap} style={{ visibility: "hidden" }}>
                <path d="M-7.3-47H7.3L7.7-27 7.4-3 6.4 9 5.4 13H-5.4L-6.4 9-7.4-3-7.7-27Z" fill="url(#pen-lacquer)" />
                <path d="M-7.7-46H7.7V-43H-7.7ZM-5.4 13H5.4L3.4 16.6Q0 17.6-3.4 16.6Z" fill="url(#pen-silver)" />
              </g>
            </g>
          </g>
        </svg>
      </div>
    </>
  );
}
