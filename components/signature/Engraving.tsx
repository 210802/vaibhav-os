/** Ink drawings for projects with nothing public to photograph. Drawings, not screenshots: no invented figures on them. */
const wave = (n: number, f: (i: number) => number, x0 = 60, x1 = 580) =>
  Array.from({ length: n }, (_, i) => `${i ? "L" : "M"}${(x0 + ((x1 - x0) * i) / (n - 1)).toFixed(1)} ${f(i).toFixed(1)}`).join("");
const price = (i: number) => 205 - i * 1.9 + Math.sin(i * 0.9) * 26 + Math.sin(i * 2.3) * 13;

const art: Record<string, React.ReactNode> = {
  // A score that holds, then falls, circled
  pragma: (
    <>
      {Array.from({ length: 13 }, (_, i) => <path key={i} className="thin" d={`M${60 + i * 43.3} 340v${i % 4 ? 7 : 13}`} />)}
      <path d="M60 340H580" />
      <path className="thin" d="M60 90H580M60 173H580M60 256H580" strokeDasharray="2 7" />
      <path className="bold" d="M60 128L103 118 147 131 190 120 233 126 277 117 320 129 363 136 407 214 450 262 493 270 537 288 580 296" />
      <path className="seal" d="M438 152C484 170 486 262 440 292 396 318 352 276 352 214 352 160 394 134 448 158" />
    </>
  ),
  // Candles with a volume-weighted average running through them
  vwap: (
    <>
      <path d="M60 350H580" />
      {Array.from({ length: 27 }, (_, i) => {
        const x = 70 + i * 19.2, y = price(i), h = 10 + Math.abs(Math.sin(i * 1.7)) * 26, v = 8 + Math.abs(Math.sin(i * 1.1)) * 34;
        return (
          <g key={i}>
            <path d={`M${x} ${(y - h * 1.1).toFixed(1)}V${(y + h * 1.1).toFixed(1)}`} />
            <path className={i % 3 ? "bold" : undefined} d={`M${x - 5} ${(y - h / 2).toFixed(1)}h10v${h.toFixed(1)}h-10z`} />
            <path className="thin" d={`M${x - 4} 350v${(-v).toFixed(1)}h8v${v.toFixed(1)}`} />
          </g>
        );
      })}
      <path className="bold" d={wave(40, (i) => 212 - i * 1.05 + Math.sin(i * 0.28) * 7)} />
    </>
  ),
  // A report whose findings are each ticked off
  fixture: (
    <>
      <path className="thin" d="M212 58H452V362H212Z" />
      <path d="M190 42H400L436 78V346H190ZM400 42V78H436" />
      <path className="bold" d="M218 88H330" />
      {Array.from({ length: 6 }, (_, i) => {
        const y = 128 + i * 36;
        return (
          <g key={i}>
            <path d={`M218 ${y - 9}h16v16h-16z`} />
            <path className="bold" d={`M221 ${y - 2}l5 6 12-17`} />
            <path className="thin" d={`M252 ${y - 4}H${404 - ((i * 37) % 60)}M252 ${y + 6}H${370 - ((i * 53) % 70)}`} />
          </g>
        );
      })}
    </>
  ),
};

export default function Engraving({ id }: { id: string }) {
  return (
    <svg className="s-engraving" viewBox="0 0 640 400" aria-hidden>
      <path className="thin" d="M14 14H626V386H14Z" />
      {art[id]}
    </svg>
  );
}
