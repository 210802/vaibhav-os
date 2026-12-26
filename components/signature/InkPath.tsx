"use client";

import { useEffect, useRef } from "react";
import { director } from "@/lib/ink/director";
import { DrawSegment } from "@/lib/ink/draw";

/** An SVG path the pen draws when it gets there. `ms` is drawing time, `within` the most a reader may wait for it. */
export default function InkPath({ d, ms, within, className }: { d: string; ms: number; within: number; className?: string }) {
  const path = useRef<SVGPathElement>(null);
  useEffect(() => director.add(new DrawSegment(path.current!, ms, within)), [ms, within]);
  return <path ref={path} d={d} className={className} />;
}
