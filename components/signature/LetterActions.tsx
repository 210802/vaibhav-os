"use client";

import { useEffect, useRef, useState } from "react";
import { LETTER } from "@/lib/signature";

const CATCH = 140, SNAP = 220;

/** The button that holds on to the cursor with a thread of ink. */
export function WriteButton({ email }: { email: string }) {
  const button = useRef<HTMLAnchorElement>(null);
  const thread = useRef<SVGPathElement>(null);

  useEffect(() => {
    const a = button.current!, path = thread.current!;
    if (!window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let held = false, raf = 0, last = 0;
    const tip = { x: 0, y: 0 }, goal = { x: 0, y: 0 }, root = { x: 0, y: 0 };

    const frame = (t: number) => {
      raf = 0;
      const dt = last ? Math.min(100, t - last) : 16, k = 1 - Math.exp(-dt / (held ? 38 : 70));
      last = t;
      tip.x += ((held ? goal.x : root.x) - tip.x) * k;
      tip.y += ((held ? goal.y : root.y) - tip.y) * k;
      const dx = tip.x - root.x, dy = tip.y - root.y, d = Math.hypot(dx, dy);
      if (d < 1.5) { path.setAttribute("d", ""); if (!held) { last = 0; return; } }
      else {
        const nx = -dy / d, ny = dx / d, s = Math.max(0, 1 - d / (SNAP + 30));
        const base = 4 + 13 * s, mid = 0.7 + 5 * s * s, end = 1.6 + 3.4 * s, sag = Math.min(16, d * 0.09);
        const mx = root.x + dx * 0.5, my = root.y + dy * 0.5 + sag;
        const p = (x: number, y: number, w: number) => `${(x + nx * w).toFixed(1)} ${(y + ny * w).toFixed(1)}`;
        path.setAttribute("d",
          `M${p(root.x, root.y, base)}Q${p(mx, my, mid)} ${p(tip.x, tip.y, end)}A${end.toFixed(1)} ${end.toFixed(1)} 0 1 0 ${p(tip.x, tip.y, -end)}Q${p(mx, my, -mid)} ${p(root.x, root.y, -base)}Z`);
      }
      const still = Math.abs((held ? goal.x : root.x) - tip.x) + Math.abs((held ? goal.y : root.y) - tip.y) < 0.3;
      if (!still) wake();
      else last = 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const move = (e: PointerEvent) => {
      const r = a.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const ex = Math.min(r.width, Math.max(0, x)), ey = Math.min(r.height, Math.max(0, y)), d = Math.hypot(x - ex, y - ey);
      if (!held && (d === 0 || d > CATCH)) return;
      if (!held) { held = true; tip.x = ex; tip.y = ey; }
      if (d > SNAP || d === 0) held = false;
      // Leave from a little inside the edge, so the thread grows out of the button
      root.x = Math.min(r.width - 14, Math.max(14, ex));
      root.y = Math.min(r.height - 10, Math.max(10, ey));
      goal.x = x; goal.y = y;
      wake();
    };
    const drop = () => { held = false; wake(); };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", drop);
    window.addEventListener("scroll", drop, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", drop);
      window.removeEventListener("scroll", drop);
    };
  }, []);

  return (
    <span className="s-write">
      <svg aria-hidden width="1" height="1"><path ref={thread} /></svg>
      <a ref={button} href={`mailto:${email}`}>{LETTER.button}</a>
    </span>
  );
}

export function CopyAddress({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button type="button" className="s-link" aria-live="polite" onClick={() => navigator.clipboard.writeText(email).then(() => setCopied(true), () => {})}>
      {copied ? LETTER.copied : LETTER.copy}
    </button>
  );
}
