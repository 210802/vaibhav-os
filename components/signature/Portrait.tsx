"use client";

import { useEffect, useRef } from "react";

const REACH = 46, PUSH = 20; // in portrait units (480 wide)

/** The stippled portrait. Dots part around the cursor and drift back. Data loads only when the sheet is near. */
export default function Portrait({ label }: { label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current!, cv = canvas.current!, ctx = cv.getContext("2d")!;
    let data: { w: number; h: number; d: number[] } | null = null;
    let off = new Float32Array(0), raf = 0, last = 0, alive = true;
    const mouse = { x: -999, y: -999 };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    const frame = (t: number) => {
      raf = 0;
      if (!data) return;
      const { w, d } = data, k = cv.width / w, ease = 1 - Math.exp(-(last ? Math.min(50, t - last) : 16) / 110);
      last = t;
      let moving = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = "#1a2756"; // always blue ink on a pale plate: silver dots at night would print a negative
      ctx.beginPath();
      for (let i = 0; i < d.length; i += 3) {
        const x = d[i] / 10, y = d[i + 1] / 10, j = (i / 3) * 2, dx = x - mouse.x, dy = y - mouse.y, r = Math.hypot(dx, dy);
        const f = r < REACH ? ((1 - r / REACH) ** 2 * PUSH) / (r || 1) : 0;
        const ex = dx * f - off[j], ey = dy * f - off[j + 1];
        off[j] += ex * ease;
        off[j + 1] += ey * ease;
        if (Math.abs(ex) + Math.abs(ey) > 0.05) moving = true;
        const X = (x + off[j]) * k, Y = (y + off[j + 1]) * k, R = (d[i + 2] / 100) * k;
        ctx.moveTo(X + R, Y);
        ctx.arc(X, Y, R, 0, 6.2832);
      }
      ctx.fill();
      if (moving) wake();
      else last = 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const size = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(el.clientWidth * dpr);
      cv.height = Math.round(el.clientHeight * dpr);
      wake();
    });
    size.observe(el);

    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const m = (await import("@/lib/ink/portrait.json")).default;
      if (!alive) return;
      data = m;
      off = new Float32Array((m.d.length / 3) * 2);
      wake();
    }, { rootMargin: "80%" });
    near.observe(el);

    const move = (e: PointerEvent) => {
      if (still.matches || e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * (data?.w ?? 480);
      mouse.y = ((e.clientY - r.top) / r.height) * (data?.h ?? 600);
      wake();
    };
    const leave = () => { mouse.x = mouse.y = -999; wake(); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      size.disconnect();
      near.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={box} className="s-portrait" role="img" aria-label={label}>
      <canvas ref={canvas} aria-hidden />
    </div>
  );
}
