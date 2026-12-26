import { STUDIES } from "@/lib/signature";
import Compare from "./Compare";
import Handwritten from "./Handwritten";
import InkPath from "./InkPath";

const SCORE =
  "M30 92C62 84 74 98 104 94S150 78 182 86 226 100 258 92 300 80 330 90C356 98 366 112 384 150 402 190 416 222 446 232 482 242 500 238 530 250 552 258 572 262 602 266";
const CIRCLE = "M352 78C402 64 462 104 470 168 478 232 436 270 394 262 344 252 324 190 330 136 334 100 350 80 384 74";

export default function Studies() {
  const { pragma, lifeos, vwap } = STUDIES;
  return (
    <>
      <h2 className="s-title">{STUDIES.heading}</h2>

      <article className="s-study">
        <figure className="s-chart" data-ink-group>
          <figcaption>
            <span>{pragma.chart.label}</span>
            <span>{pragma.chart.note}</span>
          </figcaption>
          <svg viewBox="0 0 640 340" role="img" aria-label={pragma.chart.alt}>
            <path className="s-rule" d="M30 310H610" />
            {Array.from({ length: 12 }, (_, i) => <path key={i} className="s-rule" d={`M${30 + i * 52} 310v${i % 4 ? 6 : 11}`} />)}
            <InkPath d={SCORE} ms={1000} within={1500} className="s-score" />
            <InkPath d={CIRCLE} ms={520} within={2200} className="s-flag" />
          </svg>
          <Handwritten phrase="Sudden drop" as="p" className="s-hand-note" budget={3000} />
        </figure>
        <div className="s-study-text">
          <h3>{pragma.name}</h3>
          <p>{pragma.lead}</p>
          <ul>{pragma.points.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      </article>

      <article className="s-study s-study-wide">
        <div className="s-study-text">
          <h3>{lifeos.name}</h3>
          <p>{lifeos.lead}</p>
        </div>
        <Compare />
        <p className="s-closing">{lifeos.closing}</p>
        <aside className="s-margin-note">
          <h3>{vwap.name}</h3>
          {vwap.body.map((p) => <p key={p}>{p}</p>)}
        </aside>
      </article>
    </>
  );
}
