import { APART, PARTS, type PartName } from "@/lib/ink/types";
import { INSTRUMENT } from "@/lib/signature";

/** Each part in pen units, nib pointing left. Shown wherever the 3D pen is not. */
const ART: Record<PartName, React.ReactNode> = {
  nib: (
    <>
      <path d="M0 0C1.2-5 4.7-9 4.7-14.5L3.8-28H-3.8L-4.7-14.5C-4.7-9-1.2-5 0 0Z" fill="url(#pen-silver)" />
      <path d="M0-1V-13.4" stroke="#20263a" strokeWidth="0.3" /><circle cy="-14.5" r="1.15" fill="#20263a" />
    </>
  ),
  feed: (
    <>
      <path d="M-0.5-3H0.5L2.2-12 2.4-26H-2.4L-2.2-12Z" fill="#1b2030" />
      {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${-1.4 - Math.min(1.8, i * 0.3)}-${6.5 + i * 1.6}H${1.4 + Math.min(1.8, i * 0.3)}`} stroke="#1b2030" strokeWidth="0.9" />)}
    </>
  ),
  grip: (
    <>
      <path d="M-4.8-21.6H4.8L4.5-25 5.6-46H-5.6L-4.5-25Z" fill="url(#pen-lacquer)" />
      <path d="M-4.9-22.1H4.9V-22.9H-4.9Z" fill="url(#pen-silver)" />
    </>
  ),
  converter: (
    <>
      <path d="M-2.2-47H2.2L2.6-48V-78L1.6-79V-86H-1.6V-79L-2.6-78V-48Z" fill="url(#pen-lacquer)" />
      <path d="M-2.8-55.6H2.8V-56.4H-2.8ZM-2.8-75.5H2.8V-77H-2.8Z" fill="url(#pen-silver)" />
    </>
  ),
  ink: <path d="M0-55C2.4-55.6 3.8-57.4 3.7-59.4 3.5-62 1.2-63.6 0-65.4-1.2-63.6-3.5-62-3.7-59.4-3.8-57.4-2.4-55.6 0-55Z" fill="url(#pen-lacquer)" />,
  barrel: (
    <>
      <path d="M-6.3-47.4H6.3L6.8-76 6.5-94 4.5-125H-4.5L-6.5-94-6.8-76Z" fill="url(#pen-lacquer)" />
      <path d="M-6.4-46H6.4V-47.4H-6.4ZM-4.6-125H4.6L3.4-129Q0-131.4-3.4-129Z" fill="url(#pen-silver)" />
    </>
  ),
  cap: (
    <>
      <path d="M-7.2-400H7.2L7.7-420 7.4-444 6.4-456 5.4-460H-5.4L-6.4-456-7.4-444-7.7-420Z" fill="url(#pen-lacquer)" />
      <path d="M-7.8-402H7.8V-404.6H-7.8ZM-5.4-459.8H5.4L3.4-463.4Q0-464.6-3.4-463.4Z" fill="url(#pen-silver)" />
    </>
  ),
};

/** The pen, taken apart: every part is a skill group. The director drives --turn and --open while the sheet is pinned. */
export default function Instrument() {
  return (
    <div className="s-instrument" data-ink-pin>
      <div className="s-instrument-pin">
        <ul className="s-parts">
          {INSTRUMENT.map(({ part, label, group, skills }, i) => {
            const { at, len, apart } = PARTS[part];
            return (
              <li
                key={part}
                className="s-part"
                data-part={part}
                data-low={i % 2 ? "" : undefined}
                style={{ "--at": apart / APART, "--len": len / APART, "--shut": (Math.min(at, 200) - apart) / APART } as React.CSSProperties}
              >
                <svg viewBox={`${at} -9 ${len} 18`} aria-hidden><g transform="rotate(90)">{ART[part]}</g></svg>
                <div className="s-part-text">
                  <h3>{group}</h3>
                  <p>{skills}</p>
                  <p className="s-part-name">{label}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
