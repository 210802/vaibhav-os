"use client";

import { useRef } from "react";
import { STUDIES } from "@/lib/signature";

const towers = [30, 92, 150, 214, 270, 340, 402, 470, 540, 602, 668, 730, 800, 862, 930, 996, 1052];

/** The LifeOS front page as an ink wireframe, laid out over the screenshot in the same places. */
function Sketch() {
  return (
    <svg className="s-sketch" viewBox="0 0 1120 700" preserveAspectRatio="none" aria-hidden>
      <path d="M12 14 1106 10 1110 688 10 692Z" />
      <path d="M534 98 586 97" />
      <path className="bold" d="M308 162C420 154 700 166 812 160M332 214C440 206 680 218 790 212M308 264C440 256 690 268 816 262" />
      <path d="M412 314 708 315" strokeDasharray="7 6" />
      {[226, 452, 680].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 361 ${x + 214} 358 ${x + 216} 505 ${x - 2} 507Z`} />
          <circle cx={x + 28} cy={396} r={11} />
          <path className="bold" d={`M${x + 18} 431H${x + 130 - i * 9}`} />
          <path d={`M${x + 18} 454H${x + 186}M${x + 18} 473H${x + 164 - i * 14}`} />
        </g>
      ))}
      {towers.map((x, i) => {
        const h = 90 + ((i * 67) % 150);
        return <path key={x} className="thin" d={`M${x} 628V${628 - h}H${x + 40}V628M${x + 11} ${640 - h}v${h - 30}M${x + 27} ${640 - h}v${h - 30}`} strokeDasharray={i % 2 ? undefined : "9 5"} />;
      })}
      <path d="M30 630H1092M460 672H664" />
    </svg>
  );
}

export default function Compare() {
  const box = useRef<HTMLDivElement>(null);
  const { range, sketch, app } = STUDIES.lifeos;
  return (
    <div ref={box} className="s-compare">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/work/lifeos.webp" alt="The LifeOS front page" width={1120} height={700} loading="lazy" decoding="async" />
      <Sketch />
      <span className="s-compare-bar" aria-hidden />
      <input
        type="range"
        min={0}
        max={100}
        defaultValue={50}
        aria-label={range}
        onInput={(e) => box.current!.style.setProperty("--x", e.currentTarget.value + "%")}
      />
      <span className="s-compare-tag" aria-hidden>{sketch}</span>
      <span className="s-compare-tag" aria-hidden>{app}</span>
    </div>
  );
}
