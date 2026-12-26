"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { director } from "@/lib/ink/director";
import { PAD, phraseEm, WriteSegment, type PhraseText } from "@/lib/ink/write";

type Props = { phrase: PhraseText; as?: "h1" | "h2" | "p"; className?: string; signing?: boolean; budget?: number };

/** A phrase written by the pen. The words stay in the DOM; the canvas is decoration. */
export default function Handwritten({ phrase, as: Tag = "h2", className = "", signing = false, budget }: Props) {
  const box = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => director.add(new WriteSegment(box.current!, canvas.current!, phrase, signing, budget)), [phrase, signing, budget]);

  const w = phraseEm(phrase);
  return (
    <Tag
      ref={box}
      className={`s-hand ${className}`}
      style={{ "--w": w, aspectRatio: `${w + 2 * PAD.x} / ${PAD.top + PAD.bottom}` } as CSSProperties}
    >
      <span className="s-hand-text">{phrase}</span>
      <canvas ref={canvas} aria-hidden />
    </Tag>
  );
}
