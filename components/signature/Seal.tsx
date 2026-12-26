"use client";

import { useEffect, useRef } from "react";
import { SIGNED_OFF } from "@/lib/ink/director";

const SIZE = 300, C = SIZE / 2, R = 50, STEP = 2.5;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Edge of the pressed wax: round, but not perfectly. */
const edge = (a: number) => R + 2.6 * Math.sin(a * 3 + 0.6) + 1.7 * Math.sin(a * 7 + 2) + 1.1 * Math.sin(a * 11);

/** The seal as dithered dots, with a V pressed into it. */
function makeDots() {
  const dots: { x: number; y: number; r: number; vx: number; vy: number }[] = [];
  let seed = 11;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  // Dots on concentric rings that follow the wax, so the rim stays smooth
  for (let ring = 0; ring * STEP <= R; ring++) {
    const n = Math.max(1, Math.round((2 * Math.PI * ring * STEP) / STEP));
    for (let i = 0; i < n; i++) {
      const a = ((i + (ring % 2) / 2) / n) * 2 * Math.PI, d = (ring * STEP * edge(a)) / R, x = Math.cos(a) * d, y = Math.sin(a) * d;
      const t = (y + 19) / 36, arm = Math.abs(Math.abs(x) - 15 * (1 - t)); // distance to the strokes of the V
      const v = t > 0 && t < 1.03 && arm < (x < 0 ? 3.9 : 2.2);
      const groove = Math.abs(ring * STEP - R * 0.79) < STEP * 0.6;
      const light = 0.5 - ((x + y) / (R * 3.2)) * 0.8; // lit from the top left, like the pen
      if (v || groove || (light > 0.6 && BAYER[(ring % 4) * 4 + (i % 4)] / 16 > 1.6 - light)) continue;
      const out = a + (rnd() - 0.5) * 0.9, speed = 22 + rnd() * 70;
      dots.push({ x, y, r: 1.34 - light * 0.22, vx: Math.cos(out) * speed, vy: Math.sin(out) * speed });
    }
  }
  return dots;
}

/** An oxblood seal that lands when the pen has signed, bursts into dots and settles. */
export default function Seal() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = canvas.current!, ctx = cv.getContext("2d")!, dots = makeDots(), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cv.height = SIZE * dpr;
    let start = 0, raf = 0, shown = false, delay = 0;
    const draw = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      if (!shown) return;
      ctx.translate(C, C);
      ctx.rotate(-0.16);
      ctx.fillStyle = getComputedStyle(cv).color;
      if (t < 260) { // the wax comes down
        const k = t / 260, s = 1.5 - 0.5 * k * k;
        ctx.globalAlpha = k;
        ctx.scale(s, s);
        ctx.beginPath();
        for (let a = 0; a < 6.3; a += 0.08) ctx.lineTo(Math.cos(a) * edge(a), Math.sin(a) * edge(a));
        ctx.fill();
        ctx.globalAlpha = 1;
        return;
      }
      const u = Math.min(1, (t - 260) / 1100), away = u < 1 ? Math.sin(Math.PI * Math.pow(u, 0.42)) : 0; // out fast, back slowly
      ctx.beginPath();
      for (const d of dots) {
        const x = d.x + d.vx * away, y = d.y + d.vy * away + 10 * away * u;
        ctx.moveTo(x + d.r, y);
        ctx.arc(x, y, d.r, 0, 6.2832);
      }
      ctx.fill();
    };
    const frame = (now: number) => { raf = 0; const t = now - start; draw(t); if (shown && t < 1400) raf = requestAnimationFrame(frame); };
    const signed = (e: Event) => {
      clearTimeout(delay);
      cancelAnimationFrame(raf);
      const on = (e as CustomEvent<boolean>).detail;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { shown = on; draw(1e6); return; }
      if (!on) { shown = false; draw(0); return; }
      delay = window.setTimeout(() => { shown = true; start = performance.now(); raf = requestAnimationFrame(frame); }, 380);
    };
    const theme = new MutationObserver(() => { if (!raf) draw(1e6); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener(SIGNED_OFF, signed);
    return () => { clearTimeout(delay); cancelAnimationFrame(raf); theme.disconnect(); document.removeEventListener(SIGNED_OFF, signed); };
  }, []);
  return <canvas ref={canvas} className="s-seal" aria-hidden />;
}
