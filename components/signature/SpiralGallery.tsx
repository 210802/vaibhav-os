"use client";

import { useEffect, useRef } from "react";
import { PROJECTS, WORKS } from "@/lib/signature";
import Engraving from "./Engraving";

const N = PROJECTS.length;
const TURN = 360 / N; // one full turn of the spiral holds every project

/** Scroll in, project out: rests on each project, then turns to the next. */
const dwell = (s: number) => {
  const i = Math.round(s), d = s - i;
  return i + Math.sign(d) * 0.5 * Math.pow(Math.abs(d) * 2, 2.4);
};

/**
 * Projects hung on a spiral that turns with the page.
 * The list is the content; the spiral is decoration around it, and CSS shows the plain list when motion or scripting is off.
 */
export default function SpiralGallery() {
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const entries = useRef<(HTMLLIElement | null)[]>([]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const front = useRef(0);

  /** Scroll so that project i is at the front. */
  const goTo = (i: number, behavior: ScrollBehavior = "smooth") => {
    const el = root.current!;
    if (getComputedStyle(el.firstElementChild!).position !== "sticky") return;
    const travel = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (travel * i) / (N - 1), behavior });
  };

  useEffect(() => {
    const el = root.current!;
    let raf = 0, last = 0, shown = NaN, current = -1, card = 0;

    const place = (s: number) => {
      const small = window.innerWidth < 760;
      const radius = card * (small ? 0.92 : 0.86), pitch = card * (small ? 0.25 : 0.27);
      cards.current.forEach((c, i) => {
        if (!c) return;
        const rel = ((((i - s + N / 2) % N) + N) % N) - N / 2; // the ends of the spiral meet, out of sight at the back
        const far = Math.abs(rel);
        c.style.transform = `translateZ(${-radius}px) translateY(${rel * pitch}px) rotateY(${rel * TURN}deg) translateZ(${radius}px)`;
        c.style.zIndex = String(Math.round(100 * Math.cos((rel * TURN * Math.PI) / 180)) + 100); // nearest sheet on top
        c.style.setProperty("--fade", Math.min(0.86, far * 0.36).toFixed(3));
        c.style.opacity = Math.min(1, Math.max(0, (N / 2 - far) * 2.5)).toFixed(3);
      });
      const now = Math.round(s);
      if (now === current) return;
      current = front.current = now;
      entries.current.forEach((e, i) => e?.toggleAttribute("data-on", i === now));
      tabs.current.forEach((t, i) => (i === now ? t?.setAttribute("aria-current", "true") : t?.removeAttribute("aria-current")));
    };

    const frame = (t: number) => {
      raf = 0;
      const travel = el.offsetHeight - window.innerHeight;
      const goal = dwell(Math.min(1, Math.max(0, -el.getBoundingClientRect().top / Math.max(1, travel))) * (N - 1));
      const dt = last ? Math.min(400, t - last) : 16; // real time, so slow frames never make the details lag
      last = t;
      const next = Number.isNaN(shown) ? goal : shown + (goal - shown) * (1 - Math.exp(-dt / 90));
      shown = Math.abs(goal - next) < 0.0008 ? goal : next;
      place(shown);
      if (shown !== goal) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const resize = () => { card = cards.current[0]?.offsetWidth ?? 0; wake(); };

    // Only listen while the gallery is near the screen
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { window.addEventListener("scroll", wake, { passive: true }); wake(); }
      else window.removeEventListener("scroll", wake);
    }, { rootMargin: "20%" });
    io.observe(el);
    window.addEventListener("resize", resize);
    resize();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div ref={root} className="s-gallery">
      <div className="s-gallery-pin">
        <div className="s-stage" aria-hidden>
          {PROJECTS.map((p, i) => (
            <div
              key={p.id}
              ref={(e) => { cards.current[i] = e; }}
              className="s-card"
              onClick={() => {
                const href = p.live ?? p.source;
                if (front.current !== i) goTo(i);
                else if (href) window.open(href, "_blank", "noopener");
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.image ? <img src={p.image} alt="" width={1120} height={700} loading="lazy" decoding="async" /> : <Engraving id={p.id} />}
            </div>
          ))}
        </div>
        <ol className="s-ledger">
          {PROJECTS.map((p, i) => (
            <li
              key={p.id}
              ref={(e) => { entries.current[i] = e; }}
              className="s-entry"
              onFocus={() => { if (front.current !== i) goTo(i, "instant"); }}
            >
              <h3>{p.name}</h3>
              <div className="s-entry-body">
                <p>{p.outcome}</p>
                <p className="s-entry-stack">{p.stack}</p>
              </div>
              <div className="s-entry-links">
                {p.live && (
                  <a className="s-link" href={p.live} target="_blank" rel="noopener" aria-label={`${WORKS.live}: ${p.name}`}>{WORKS.live}</a>
                )}
                {p.source && (
                  <a className="s-link" href={p.source} target="_blank" rel="noopener" aria-label={`${WORKS.source}: ${p.name}`}>{WORKS.source}</a>
                )}
                {p.note && <span className="s-entry-note">{p.note}</span>}
              </div>
            </li>
          ))}
        </ol>
        <nav className="s-index" aria-label={WORKS.index}>
          <ul>
            {PROJECTS.map((p, i) => (
              <li key={p.id}>
                <button type="button" ref={(e) => { tabs.current[i] = e; }} onClick={() => goTo(i)}>{p.name}</button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
